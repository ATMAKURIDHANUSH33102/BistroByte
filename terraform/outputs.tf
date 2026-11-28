output "ec2_public_ip" {
  description = "Public IPv4 address of the BistroByte EC2 instance"
  value       = aws_instance.bistrobyte_ec2.public_ip
}

output "ec2_public_dns" {
  description = "Public DNS name of the BistroByte EC2 instance"
  value       = aws_instance.bistrobyte_ec2.public_dns
}

output "app_url" {
  description = "Public HTTP URL for the BistroByte frontend"
  value       = "http://${aws_instance.bistrobyte_ec2.public_ip}"
}

output "ssh_command" {
  description = "SSH command template to connect to the EC2 instance"
  value       = "ssh -i /path/to/${var.key_name}.pem ubuntu@${aws_instance.bistrobyte_ec2.public_ip}"
}
