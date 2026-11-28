# BistroByte AWS EC2 + Docker Deployment Guide

This guide deploys the complete BistroByte stack onto a single AWS EC2 instance using Terraform and Docker Compose, without modifying any application source code.

## Architecture

- **Public entry point**: `frontend` (Nginx on port `80`) serves the React SPA and proxies `/api/**` to `api-gateway:8080`.
- **Internal Docker network (`bistrobyte-net`)**:
  - `postgres` (`5432`, not publicly exposed, persistent volume `postgres_data`, database `SoaProject`)
  - `eureka-server` (`9000`, internal)
  - `user-service` (`8081`, internal)
  - `menu-service` (`8082`, internal)
  - `order-service` (`8083`, internal)
  - `api-gateway` (`8080`, internal)

---

## 1. Prerequisites

- An AWS account with an existing **EC2 Key Pair** (`.pem` file) in your target region (default `ap-south-1`).
- [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) configured locally (`aws configure`).
- [Terraform](https://developer.hashicorp.com/terraform/install) `>= 1.5.0` installed locally.
- Your GitHub repository URL (or SSH/HTTPS access) to clone the project onto the EC2 instance.

---

## 2. AWS Setup

1. Create or verify an EC2 Key Pair in the AWS Console (EC2 → Key Pairs) and save the `.pem` file locally (never commit it).
2. Configure your AWS CLI credentials locally:
   ```bash
   aws configure
   ```
3. Note your public IP (`https://checkip.amazonaws.com`) to restrict SSH port `22`.

---

## 3. Provision EC2 with Terraform

```bash
cd terraform
cp terraform.tfvars.example terraform.tfvars
```

Edit `terraform/terraform.tfvars` with your `key_name` and `allowed_ssh_cidr` (for example `"203.0.113.10/32"`).

Initialize, preview, and apply:

```bash
terraform init
terraform plan
terraform apply
```

When prompted, type `yes`. Note the `ec2_public_ip`, `app_url`, and `ssh_command` outputs.

---

## 4. Connect to EC2 & Verify Docker

Wait ~1–2 minutes after `terraform apply` for `user_data` to finish installing Docker and creating the 2 GB swapfile, then connect:

```bash
chmod 400 /path/to/your-key.pem
ssh -i /path/to/your-key.pem ubuntu@<EC2_PUBLIC_IP>
```

Verify Docker is installed (if you see a permission error on `docker`, log out and SSH back in so the `ubuntu` group membership takes effect):

```bash
docker --version
docker compose version
```

---

## 5. Deploy BistroByte on EC2

```bash
git clone https://github.com/ATMAKURIDHANUSH33102/BistroByte.git
cd BistroByte
cp .env.example .env
```

Edit `.env` and set strong values for `DB_PASSWORD` and `JWT_SECRET` (at least 32 characters for `JWT_SECRET`):

```bash
nano .env
```

Build and start all 7 containers:

```bash
docker compose up -d --build
```

---

## 6. Accessing the Frontend

Once the containers finish starting (~60–90 seconds for Spring Boot services to register with Eureka):

- Open **`http://<EC2_PUBLIC_IP>`** in your browser.
- Default seeded accounts (automatically created by `BistroByte-user-service`'s `DataInitializer` when the `users` table is empty):
  - **Admin**: `admin` / `admin123`
  - **Staff**: `staff1` / `staff123`
  - **Customer**: `customer1` / `customer123`

---

## 7. Checking Containers & Logs

```bash
# Container status
docker compose ps

# Follow logs for all services
docker compose logs -f

# Follow logs for a specific service
docker compose logs -f order-service
docker compose logs -f user-service
docker compose logs -f api-gateway
```

---

## 8. Stopping & Removing Infrastructure

Stop containers on EC2 (preserves `postgres_data` volume):

```bash
docker compose down
```

Stop containers **and** delete the database volume:

```bash
docker compose down -v
```

Destroy all AWS resources created by Terraform when finished (run locally from `terraform/`):

```bash
cd terraform
terraform destroy
```
