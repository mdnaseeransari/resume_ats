"""Service for extracting text from PDF/DOCX/TXT files and heuristic section detection."""
import io
import re
from typing import Dict, Any, Tuple
import pdfplumber
import docx

def validate_uploaded_file(file_obj, max_size_bytes: int = 5 * 1024 * 1024) -> Tuple[bool, str]:
    """Validate file size and allowed extension."""
    if not file_obj:
        return False, "No file was uploaded."

    if file_obj.size > max_size_bytes:
        return False, f"File size exceeds maximum limit of {max_size_bytes // (1024 * 1024)} MB."

    filename = getattr(file_obj, 'name', '').lower()
    allowed_extensions = ('.pdf', '.docx', '.txt')
    if not any(filename.endswith(ext) for ext in allowed_extensions):
        return False, "Unsupported file format. Please upload a PDF, DOCX, or TXT file."

    return True, ""

def extract_text_from_file(file_obj) -> str:
    """Extract full plaintext from PDF, DOCX, or TXT file object."""
    filename = getattr(file_obj, 'name', '').lower()
    content = ""

    # Ensure pointer is at beginning
    file_obj.seek(0)

    if filename.endswith('.pdf'):
        with pdfplumber.open(file_obj) as pdf:
            pages_text = []
            for page in pdf.pages:
                page_text = page.extract_text(layout=True) or page.extract_text() or ""
                if page_text.strip():
                    pages_text.append(page_text.strip())
            content = "\n\n".join(pages_text)

    elif filename.endswith('.docx'):
        doc = docx.Document(file_obj)
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        # Also extract table text
        for table in doc.tables:
            for row in table.rows:
                row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if row_cells:
                    paragraphs.append(" | ".join(row_cells))
        content = "\n".join(paragraphs)

    elif filename.endswith('.txt'):
        raw = file_obj.read()
        try:
            content = raw.decode('utf-8')
        except UnicodeDecodeError:
            content = raw.decode('latin-1', errors='ignore')

    # Normalize whitespace & weird characters
    content = re.sub(r'[\r\t]+', ' ', content)
    content = re.sub(r'\n{3,}', '\n\n', content)
    return content.strip()

def extract_contact_info_heuristics(text: str) -> Dict[str, Any]:
    """Extract contact information and detect core resume sections using regex."""
    text_lower = text.lower()

    # Email
    email_match = re.search(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+', text)
    email = email_match.group(0) if email_match else None

    # Phone (handles international, brackets, dashes)
    phone_match = re.search(r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)
    phone = phone_match.group(0) if phone_match else None

    # LinkedIn
    linkedin_match = re.search(r'linkedin\.com/in/[a-zA-Z0-9_-]+', text, re.IGNORECASE)
    has_linkedin = bool(linkedin_match or 'linkedin' in text_lower)

    # GitHub
    github_match = re.search(r'github\.com/[a-zA-Z0-9_-]+', text, re.IGNORECASE)
    has_github = bool(github_match or 'github' in text_lower)

    # Portfolio / Web
    has_portfolio = bool(re.search(r'https?://[^\s]+', text))

    # Detect Standard Sections
    has_summary = bool(re.search(r'\b(summary|objective|about\s+me|profile)\b', text_lower))
    has_experience = bool(re.search(r'\b(experience|work\s+history|employment|work\s+experience)\b', text_lower))
    has_education = bool(re.search(r'\b(education|academic|university|degree|bachelor|master|phd)\b', text_lower))
    has_skills = bool(re.search(r'\b(skills|technical\s+skills|technologies|competencies|tools)\b', text_lower))
    has_projects = bool(re.search(r'\b(projects|personal\s+projects|open\s+source)\b', text_lower))
    has_certifications = bool(re.search(r'\b(certifications|certificates|licenses)\b', text_lower))

    # Estimated word & page count
    word_count = len(text.split())
    estimated_pages = max(1, round(word_count / 450))

    return {
        'email': email,
        'has_email': bool(email),
        'phone': phone,
        'has_phone': bool(phone),
        'has_linkedin': has_linkedin,
        'has_github': has_github,
        'has_portfolio': has_portfolio,
        'has_summary': has_summary,
        'has_experience': has_experience,
        'has_education': has_education,
        'has_skills': has_skills,
        'has_projects': has_projects,
        'has_certifications': has_certifications,
        'word_count': word_count,
        'estimated_pages': estimated_pages
    }
