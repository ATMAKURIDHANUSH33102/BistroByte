variable "aws_region" {
  description = "AWS region for the BistroByte EC2 deployment"
  type        = string
  default     = "ap-south-1"
}

variable "instance_type" {
  description = "EC2 instance type (t3.micro is Free Tier eligible in regions where t2.micro is unavailable)"
  type        = string
  default     = "t3.micro"
}

variable "key_name" {
  description = "Name of an existing AWS EC2 Key Pair for SSH access"
  type        = string
}

variable "allowed_ssh_cidr" {
  description = "CIDR block allowed to SSH (port 22). Restrict to your IP/32 for security."
  type        = string
  default     = "0.0.0.0/0"
}

variable "root_volume_size_gb" {
  description = "Root EBS volume size in GB (up to 30 GB is included in AWS Free Tier)"
  type        = number
  default     = 20
}
