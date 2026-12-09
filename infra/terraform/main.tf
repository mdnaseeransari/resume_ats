provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = var.project_name
      Environment = var.environment
      ManagedBy   = "Terraform"
    }
  }
}

# -----------------------------------------------------------------------------
# Networking Lookup (Default VPC & Public Subnet)
# -----------------------------------------------------------------------------
data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }

  filter {
    name   = "default-for-az"
    values = ["true"]
  }
}

# -----------------------------------------------------------------------------
# Latest Ubuntu 24.04 LTS (Noble Numbat) AMI (Python 3.12 native)
# -----------------------------------------------------------------------------
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

# -----------------------------------------------------------------------------
# SSH Key Pair Management
# Modes:
#   1. existing_key_name set     -> reuse AWS key pair
#   2. ssh_public_key_path set   -> upload local public key
#   3. neither set (default)     -> generate RSA 4096 key pair & save .pem
# -----------------------------------------------------------------------------
locals {
  use_existing_key  = var.existing_key_name != ""
  use_local_pub_key = var.existing_key_name == "" && var.ssh_public_key_path != ""
  generate_ssh_key  = var.existing_key_name == "" && var.ssh_public_key_path == ""

  generated_pem_path = "${path.module}/${var.project_name}-${var.environment}-key.pem"
  resolved_key_path = (
    local.generate_ssh_key
    ? abspath(local.generated_pem_path)
    : pathexpand(var.ssh_private_key_path)
  )
  # When Terraform runs on Windows and Ansible runs in WSL, use ~/.ssh/ path in inventory
  is_windows_path  = can(regex("^[A-Za-z]:", local.resolved_key_path))
  ansible_key_path = local.is_windows_path ? "~/.ssh/${var.project_name}-${var.environment}-key.pem" : local.resolved_key_path
}

resource "tls_private_key" "generated" {
  count     = local.generate_ssh_key ? 1 : 0
  algorithm = "RSA"
  rsa_bits  = 4096
}

resource "local_sensitive_file" "generated_pem" {
  count           = local.generate_ssh_key ? 1 : 0
  content         = tls_private_key.generated[0].private_key_pem
  filename        = local.generated_pem_path
  file_permission = "0600"
}

resource "aws_key_pair" "deployer" {
  count      = local.use_existing_key ? 0 : 1
  key_name   = "${var.project_name}-${var.environment}-key"
  public_key = local.use_local_pub_key ? trimspace(file(pathexpand(var.ssh_public_key_path))) : tls_private_key.generated[0].public_key_openssh
}

locals {
  final_key_name = local.use_existing_key ? var.existing_key_name : aws_key_pair.deployer[0].key_name
}

# -----------------------------------------------------------------------------
# Security Group (SSH, HTTP, HTTPS)
# -----------------------------------------------------------------------------
resource "aws_security_group" "web" {
  name        = "${var.project_name}-${var.environment}-sg"
  description = "Allow SSH, HTTP, and HTTPS traffic for ${var.project_name}"
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description = "SSH access for Ansible & administration"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = var.allowed_ssh_cidrs
  }

  ingress {
    description = "HTTP web traffic"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTPS web traffic"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Allow all outbound traffic (apt, pip, Gemini API)"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.project_name}-${var.environment}-sg"
  }
}

# -----------------------------------------------------------------------------
# EC2 Instances
# -----------------------------------------------------------------------------
resource "aws_instance" "app" {
  count                       = 1 
  ami                         = data.aws_ami.ubuntu.id
  instance_type               = var.instance_type
  subnet_id                   = data.aws_subnets.default.ids[0]
  vpc_security_group_ids      = [aws_security_group.web.id]
  associate_public_ip_address = true
  key_name                    = local.final_key_name

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  root_block_device {
    volume_type           = "gp3"
    volume_size           = var.root_volume_size
    encrypted             = true
    delete_on_termination = true
  }

  tags = {
    Name = "${var.project_name}-${var.environment}-ec2-${count.index + 1}"
  }
}

resource "aws_eip" "app" {
  count    = var.allocate_elastic_ip ? length(aws_instance.app) : 0
  instance = aws_instance.app[count.index].id
  domain   = "vpc"

  tags = {
    Name = "${var.project_name}-${var.environment}-eip-${count.index + 1}"
  }
}

locals {
  public_ips  = var.allocate_elastic_ip ? aws_eip.app[*].public_ip : aws_instance.app[*].public_ip
  public_dnss = var.allocate_elastic_ip ? aws_eip.app[*].public_dns : aws_instance.app[*].public_dns
}

# -----------------------------------------------------------------------------
# Auto-generate Ansible Inventory File
# -----------------------------------------------------------------------------
resource "local_file" "ansible_inventory" {
  filename = "${path.module}/../ansible/inventory.ini"
  content = "${join("\n", concat(
    ["# Auto-generated by Terraform — do not edit manually", "[resumeiq_servers]"],
    [
      for idx, inst in aws_instance.app :
      "${var.project_name}-${var.environment}-${idx + 1} ansible_host=${local.public_ips[idx]} ansible_user=ubuntu ansible_ssh_private_key_file=${local.ansible_key_path} ansible_python_interpreter=/usr/bin/python3 ec2_public_dns=${local.public_dnss[idx]}"
    ]
  ))}\n"
  file_permission = "0644"

  depends_on = [
    aws_instance.app,
    aws_eip.app,
    local_sensitive_file.generated_pem
  ]
}
