output "instance_ids" {
  description = "IDs of the created EC2 instances."
  value       = aws_instance.app[*].id
}

output "public_ips" {
  description = "Public IP addresses of the EC2 instances."
  value       = local.public_ips
}

output "public_dns_names" {
  description = "Public DNS hostnames of the EC2 instances."
  value       = local.public_dnss
}

output "app_urls" {
  description = "Live URLs once Ansible finishes deploying ResumeIQ."
  value       = [for ip in local.public_ips : "http://${ip}"]
}

output "ssh_private_key_path" {
  description = "Path to the SSH private key used to connect to the EC2 instances."
  value       = local.resolved_key_path
}

output "ssh_commands" {
  description = "Ready-to-run SSH commands for each EC2 instance."
  value       = [for ip in local.public_ips : "ssh -i \"${local.resolved_key_path}\" ubuntu@${ip}"]
}

output "ansible_deploy_command" {
  description = "Command to deploy ResumeIQ onto all provisioned EC2 instances via Ansible."
  value       = "ansible-playbook -i inventory.ini playbook.yml"
}
