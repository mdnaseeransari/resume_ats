"""PDF Export Service: renders structured resume data to ATS-certified single-column PDF."""
import io
import logging
from typing import Dict, Any
from django.template.loader import render_to_string

logger = logging.getLogger(__name__)

def render_resume_to_pdf(resume_data: Dict[str, Any], template_name: str = 'modern', accent_color: str = '#4f46e5') -> bytes:
    """
    Render resume data dict to PDF bytes.
    Tries WeasyPrint first; gracefully falls back to xhtml2pdf if WeasyPrint system libraries are missing.
    """
    html_content = render_to_string('builder/pdf_template.html', {
        'resume': resume_data,
        'template_style': template_name or 'modern',
        'accent_color': accent_color or '#4f46e5',
    })

    # 1. Attempt WeasyPrint
    try:
        from weasyprint import HTML, CSS
        pdf_bytes = HTML(string=html_content).write_pdf()
        return pdf_bytes
    except Exception as wp_err:
        logger.warning(f"WeasyPrint rendering unavailable or failed ({wp_err}). Falling back to xhtml2pdf.")

    # 2. Fallback to xhtml2pdf (Pure Python, zero C dependencies)
    try:
        from xhtml2pdf import pisa
        output = io.BytesIO()
        pisa_status = pisa.CreatePDF(html_content, dest=output)
        if pisa_status.err:
            raise RuntimeError(f"xhtml2pdf error: {pisa_status.err}")
        return output.getvalue()
    except Exception as xh_err:
        logger.error(f"xhtml2pdf fallback failed: {xh_err}")
        # 3. Emergency simple ReportLab generator
        return _generate_emergency_reportlab_pdf(resume_data)

def _generate_emergency_reportlab_pdf(data: Dict[str, Any]) -> bytes:
    """Bare-minimum fallback using ReportLab directly."""
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()

    elements = []
    personal = data.get('personal', {})
    name = personal.get('name', 'Candidate Resume')
    elements.append(Paragraph(f"<b>{name}</b>", styles['Title']))
    
    contacts = [personal.get('email', ''), personal.get('phone', ''), personal.get('location', '')]
    elements.append(Paragraph(" | ".join([c for c in contacts if c]), styles['Normal']))
    elements.append(Spacer(1, 14))

    summary = data.get('summary', '')
    if summary:
        elements.append(Paragraph("<b>PROFESSIONAL SUMMARY</b>", styles['Heading2']))
        elements.append(Paragraph(summary, styles['Normal']))
        elements.append(Spacer(1, 10))

    doc.build(elements)
    return buffer.getvalue()
