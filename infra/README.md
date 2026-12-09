# ResumeIQ AWS Infrastructure (Terraform + Ansible)

Automated Infrastructure-as-Code (IaC) and configuration management to provision an AWS EC2 instance with **Terraform** and deploy **ResumeIQ** (Python 3.12, Django, Gunicorn, Nginx, and WeasyPrint) using **Ansible**.

---

## Architecture

1. **Terraform (`infra/terraform/`)** provisions:
   - Security Group allowing SSH (`22`), HTTP (`80`), and HTTPS (`443`)
   - SSH Key Pair (auto-generates a `.pem` key by default, or reuses your existing key)
   - Ubuntu 24.04 LTS EC2 instance (`t3.small`, encrypted 20 GB GP3 EBS volume, IMDSv2 enforced)
   - Elastic IP attached to the instance
   - Automatically generates `infra/ansible/inventory.ini` with the instance's public IP, DNS, and SSH key path

2. **Ansible (`infra/ansible/`)** configures the instance via two roles:
   - `system_setup`: Installs Python 3.12, Nginx, UFW firewall, and WeasyPrint system libraries (Pango, Cairo, GDK-PixBuf)
   - `app_deploy`: Creates the `resumeiq` system user, syncs the codebase (or clones Git), builds a virtualenv, writes `.env`, runs `migrate`, `collectstatic`, and `seed_demo`, configures a `systemd` Gunicorn socket service, and sets up Nginx as a reverse proxy

---

## Prerequisites

- **Terraform** `>= 1.5`
- **Ansible** `>= 2.14` *(on Windows, run Ansible from WSL / Ubuntu)*
- **AWS CLI** configured (`aws configure` or `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`)

---

## Step 1: Provision EC2 with Terraform

```bash
cd infra/terraform

# Optional: customize region, instance type, or SSH CIDR
cp terraform.tfvars.example terraform.tfvars

terraform init
terraform plan
terraform apply
```

Terraform automatically creates `infra/ansible/inventory.ini` (and `resumeiq-prod-key.pem` if no key was specified).

---

## Step 2: Deploy ResumeIQ with Ansible

Pass your Gemini API key via environment variable or `vars/secrets.yml`:

```bash
cd ../ansible

# Option A: pass via environment variable
export GEMINI_API_KEY="your-google-gemini-api-key"
ansible-playbook -i inventory.ini playbook.yml

# Option B: use a secrets file
cp vars/secrets.yml.example vars/secrets.yml
# Edit vars/secrets.yml with your keys, then run:
ansible-playbook -i inventory.ini playbook.yml -e @vars/secrets.yml
```

> **Windows / WSL note:** If running Ansible from WSL and you see an error about `.pem` file permissions (`UNPROTECTED PRIVATE KEY FILE`), copy the generated `.pem` into WSL:
> ```bash
> cp ../terraform/resumeiq-prod-key.pem ~/.ssh/resumeiq-prod-key.pem
> chmod 600 ~/.ssh/resumeiq-prod-key.pem
> ansible-playbook -i inventory.ini playbook.yml --private-key=~/.ssh/resumeiq-prod-key.pem
> ```

Once complete, open `http://<EC2_PUBLIC_IP>` in your browser!

---

## Redeploying Code Updates

After editing application code locally, re-run Ansible to push updates, run migrations, collect static files, and restart Gunicorn:

```bash
cd infra/ansible
ansible-playbook -i inventory.ini playbook.yml
```

---

## Teardown (Destroy AWS Resources)

To avoid ongoing AWS charges when finished:

```bash
cd infra/terraform
terraform destroy
```
