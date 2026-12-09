# ResumeIQ &mdash; AI Resume Intelligence, ATS Optimizer & Live Builder

![ResumeIQ Banner](https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=1200&q=80)

> A modern, production-grade web application engineered like a two-person startup product (Senior Engineer + Product Designer). Built with **Django 5.x**, **React 18**, **Tailwind CSS**, **Google Gemini 2.5**, and **WeasyPrint**.

---

## 🌟 Key Highlights & Features

### 1. 🔍 Resume Analyzer (`/analyze/`)
- **Drag-and-Drop Parsing:** Supports PDF, DOCX, and TXT (up to 5 MB) using `pdfplumber` and `python-docx`.
- **6-Vector Scoring Rubric:** Calibrated against top-tier tech screening bars (Impact, Keywords, Structure, Clarity, Formatting, Length).
- **Interactive Radar Profile:** Powered by Chart.js.
- **Copyable Bullet Rewrites:** High-impact XYZ replacements (Accomplished [X] measured by [Y] by doing [Z]).
- **Contact & ATS Checklist:** Automatic heuristic detection of email, phone, LinkedIn, GitHub, and section headings.
- **Deterministic Caching:** SHA-256 hash caching prevents redundant Gemini API calls.

### 2. 🎯 Job Description ATS Matcher (`/optimize/`)
- **Deterministic N-Gram Pre-Scan:** Runs keyword overlap algorithms in Python *before* calling Gemini to avoid hallucinated scores.
- **Categorized Keyword Chips:** Matched skills (green), missing hard skills (rose), missing cloud tools (amber), and missing soft skills (violet).
- **Tailored Executive Summary & Rewrites:** Auto-generates customized resume summaries and bullets aligned directly to the target JD.
- **ATS Formatting Warnings:** Highlights multi-column pipes, tab spacing risks, and unconventional headers.

### 3. 🛠️ Live Split-Pane Resume Builder (`/builder/`)
- **Real-Time Synchronized Preview:** Form editor on the left with live, debounced ATS paper preview on the right.
- **3 ATS-Certified Templates:**
  - `Modern`: Contemporary tech typography with customizable accent colors.
  - `Classic`: Centered serif header with horizontal divider rules for traditional industries.
  - `Minimal`: Ultra-compact, high-density layout.
- **✨ "Improve with AI" Modal:** 1-click alternative suggestions (Quantified Scale, Technical Leadership, Concise Action) applied directly into form fields.
- **Debounced Cloud Autosave:** Continuous saving to PostgreSQL/SQLite and localStorage.
- **1-Click PDF Export:** Clean single-column ATS PDF output powered by WeasyPrint with automatic fallback to pure-Python `xhtml2pdf`.

### 4. 📊 Candidate Dashboard & Auth (`/accounts/dashboard/`)
- Email or username authentication with clean Tailwind forms.
- Score velocity line chart tracing ATS score progression across scans.
- Resume management (edit in builder, download PDF, delete).
- Diagnostic scan history with 1-click retargeting.
- Settings page with profile update, password change, and verified account deletion (`DELETE`).

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph Client["Client (Browser)"]
        UI["Tailwind CSS + Dark Mode"]
        ReactApps["React 18 Interactive Islands (Upload, ATS Matcher, Builder)"]
        Charts["Chart.js (Radar & Score Trend)"]
    end

    subgraph Django["Django 5.x Application Server"]
        Router["URL Router & Middleware (CSRF, WhiteNoise)"]
        Views["Service Views (Analyzer, Optimizer, Builder, Auth)"]
        
        subgraph Services["Services Layer"]
            Parsing["services/parsing.py (pdfplumber, docx)"]
            Scoring["services/scoring.py (Deterministic NLP & N-Grams)"]
            Gemini["services/gemini.py (Official google-genai SDK)"]
            PDF["services/pdf.py (WeasyPrint / xhtml2pdf)"]
        end
        
        subgraph Storage["Data Tier"]
            DB[(SQLite / PostgreSQL)]
            Cache[("SHA-256 Hash Cache")]
        end
    end

    subgraph AI["Google AI Cloud"]
        GeminiAPI["Gemini 2.5 Flash API (Structured JSON Schema)"]
    end

    Client --> Router
    Router --> Views
    Views --> Services
    Services --> Storage
    Gemini --> GeminiAPI
```

---

## 🚀 Quickstart & Local Setup

### 1. Prerequisites
- Python 3.12+ (Python 3.14 compatible)
- pip

### 2. Clone and Setup Environment
```bash
git clone <repo-url>
cd AI-Resume

# Create virtual environment (optional but recommended)
python -m venv venv
# Linux / macOS:
source venv/bin/activate
# Windows PowerShell:
.\venv\Scripts\Activate.ps1
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

| Variable | Description | Default |
| :--- | :--- | :--- |
| `SECRET_KEY` | Django cryptographic secret | `django-insecure-...` |
| `DEBUG` | Enable debug mode | `True` |
| `DJANGO_ENV` | `dev` for SQLite, `prod` for PostgreSQL | `dev` |
| `ALLOWED_HOSTS` | Comma-separated allowed hostnames | `*` |
| `GEMINI_API_KEY` | Google Gemini API Key *(Leave empty for instant Demo Mode)* | `""` |
| `GEMINI_MODEL` | Gemini model variant | `gemini-2.5-flash` |
| `DATABASE_URL` | PostgreSQL connection string (production) | `sqlite:///db.sqlite3` |

> **Note on Demo Mode:** If `GEMINI_API_KEY` is omitted, ResumeIQ automatically runs in **Zero-Config Demo Mode**. It produces rich, realistic analyses and bullet rewrites without making external network calls!

### 5. Run Migrations & Seed Demo Data
```bash
python manage.py migrate
python manage.py seed_demo
```

### 6. Start the Server
```bash
python manage.py runserver
```
Visit **[http://127.0.0.1:8000](http://127.0.0.1:8000)** in your browser!

### 🔑 Demo Account Credentials
- **Username:** `demo`
- **Email:** `demo@resumeiq.com`
- **Password:** `demo123456`

---

## 🧪 Running Tests

The test suite covers deterministic scoring, keyword tokenization, contact info heuristics, cache behavior, and core page views:

```bash
python manage.py test
```

---

## 🌐 Production Deployment (Render / Heroku)

### Render Deployment (1-Click)
1. Fork or push this repository to GitHub.
2. In [Render](https://render.com), create a new **Web Service** connected to your repository.
3. Select **Python** runtime.
4. Set Build Command to: `./build.sh`
5. Set Start Command to: `gunicorn config.wsgi:application`
6. Add Environment Variables:
   - `DJANGO_ENV`: `prod`
   - `SECRET_KEY`: *(Generate a random 50-character string)*
   - `GEMINI_API_KEY`: *(Your Google AI Studio Key)*
   - `DATABASE_URL`: *(Attach a Render PostgreSQL database)*

### WeasyPrint System Dependencies
WeasyPrint relies on system-level Pango and Cairo libraries.
- **On Linux / Render / EC2:** Handled automatically via Ansible (`infra/ansible/roles/system_setup`) or standard distribution packages.
- **On Windows / Non-Pango environments:** ResumeIQ features an automatic fallback to `xhtml2pdf` and `reportlab`, ensuring PDF downloads remain 100% operational regardless of the host environment.

---

## ☁️ AWS EC2 Deployment (Terraform + Ansible)

Automated infrastructure provisioning and deployment files live under [`infra/`](infra/README.md):

1. **Provision EC2 with Terraform** (Security Group, Ubuntu 24.04 LTS EC2, Elastic IP, SSH Key Pair, and auto-generated Ansible inventory):
   ```bash
   cd infra/terraform
   terraform init
   terraform apply
   ```
2. **Deploy App with Ansible** (Python venv, WeasyPrint libs, `.env`, migrations, static files, Gunicorn systemd service, Nginx reverse proxy):
   ```bash
   cd ../ansible
   export GEMINI_API_KEY="your-gemini-api-key"
   ansible-playbook -i inventory.ini playbook.yml
   ```
3. **Teardown when done:**
   ```bash
   cd ../terraform
   terraform destroy
   ```

See [`infra/README.md`](infra/README.md) for custom variables, `secrets.yml`, Git-based deployment, and WSL instructions.

---

## 🛡️ Security & Privacy
- **CSRF Protection:** Enforced across all AJAX, React `fetch()`, and HTMX requests.
- **File Validation:** Server-side validation of file extension, MIME type, and size limits (max 5 MB).
- **PII Scrubbing:** Guest analyses are stored ephemerally; raw resume content is never logged or used for public model training.
- **Self-Service Erasure:** One-click account and data destruction available in User Settings.

---

## 📄 License
MIT License. Built for candidates aiming for top-tier engineering roles.
