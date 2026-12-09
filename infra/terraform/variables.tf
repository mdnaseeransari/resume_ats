variable "aws_region" {
  description = "AWS region to deploy the EC2 instance into."
  type        = string
  default     = "us-east-1"
}

variable "project_name" {
  description = "Project prefix used for AWS resource naming and tags."
  type        = string
  default     = "resumeiq"
}

variable "environment" {
  description = "Deployment environment label (e.g., prod, staging)."
  type        = string
  default     = "prod"
}

variable "instance_type" {
  description = "EC2 instance type. t3.small (2 GB RAM) is recommended for Django + WeasyPrint; t3.micro works for light demos."
  type        = string
  default     = "t3.small"
}

variable "root_volume_size" {
  description = "Root EBS volume size in GiB."
  type        = number
  default     = 20
}

variable "allowed_ssh_cidrs" {
  description = "List of CIDR blocks permitted to SSH (port 22) into the EC2 instance. Restrict to your IP (e.g., [\"1.2.3.4/32\"]) for production."
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "existing_key_name" {
  description = "Optional name of an existing AWS EC2 Key Pair. Leave empty to create one from ssh_public_key_path or auto-generate a new key."
  type        = string
  default     = ""
}

variable "ssh_public_key_path" {
  description = "Optional path to an existing local SSH public key (e.g., ~/.ssh/id_ed25519.pub). Used when existing_key_name is empty."
  type        = string
  default     = ""
}

variable "ssh_private_key_path" {
  description = "Path to the matching local SSH private key when using existing_key_name or ssh_public_key_path."
  type        = string
  default     = "~/.ssh/id_rsa"
}

variable "allocate_elastic_ip" {
  description = "Allocate and attach an Elastic IP so the public IP remains static across instance restarts."
  type        = bool
  default     = true
}
