import json
from django.shortcuts import render, get_object_or_404, redirect
from django.http import JsonResponse, HttpResponse, HttpResponseBadRequest
from django.views.decorators.http import require_POST
from django.contrib import messages

from .models import Resume
from apps.analyzer.models import Analysis
from services.gemini import GeminiService
from services.pdf import render_resume_to_pdf

DEFAULT_STARTER_DATA = {
    "personal": {
        "name": "Alex Rivera",
        "email": "alex.rivera@email.com",
        "phone": "(555) 234-5678",
        "location": "San Francisco, CA",
        "linkedin": "linkedin.com/in/alexrivera-dev",
        "github": "github.com/alexrivera",
        "portfolio": "alexrivera.dev"
    },
    "summary": "Senior Full-Stack Engineer with 5+ years of experience designing and scaling distributed web applications and high-throughput microservices. Proven track record of reducing latency and optimizing cloud infrastructure across AWS and GCP.",
    "experience": [
        {
            "id": "exp-1",
            "title": "Senior Software Engineer",
            "company": "CloudScale Systems",
            "location": "San Francisco, CA",
            "start_date": "2022",
            "end_date": "Present",
            "bullets": [
                "Architected 14 asynchronous RESTful API endpoints in Python/Django, handling 1.2M daily queries while cutting p99 response time by 42%.",
                "Optimized complex PostgreSQL query execution plans and implemented Redis caching, reducing database server CPU utilization from 85% to 32%.",
                "Spearheaded zero-downtime database migration for 4.5TB of user telemetry data to AWS RDS with automated failover."
            ]
        },
        {
            "id": "exp-2",
            "title": "Software Engineer",
            "company": "Nexus Interactive",
            "location": "San Francisco, CA",
            "start_date": "2020",
            "end_date": "2022",
            "bullets": [
                "Developed customer-facing React components with TypeScript and Redux, improving core web vitals and mobile bounce rate by 18%.",
                "Integrated Stripe payment gateway and webhook handlers processing over $850k in monthly recurring revenue with 99.98% reliability.",
                "Automated CI/CD deployment pipelines using GitHub Actions, decreasing build and test deployment cycles from 45 to 7 minutes."
            ]
        }
    ],
    "projects": [
        {
            "id": "proj-1",
            "name": "DevPulse - Realtime Telemetry Platform",
            "tech_stack": "Python, FastAPI, Redis, Docker, React",
            "link": "github.com/alexrivera/devpulse",
            "bullets": [
                "Engineered distributed log streaming service consuming Kafka topics and writing to ClickHouse at 15k events/second.",
                "Constructed modern responsive analytics dashboard in React with Tailwind CSS and Recharts."
            ]
        }
    ],
    "skills": [
        {
            "id": "sk-1",
            "category": "Languages",
            "items": "Python, TypeScript, JavaScript, Go, SQL, HTML/CSS"
        },
        {
            "id": "sk-2",
            "category": "Frameworks",
            "items": "Django, FastAPI, React, Next.js, Node.js, Tailwind CSS"
        },
        {
            "id": "sk-3",
            "category": "Databases & Cloud",
            "items": "PostgreSQL, Redis, AWS (ECS, S3, RDS, Lambda), Docker, Git, CI/CD"
        }
    ],
    "education": [
        {
            "id": "edu-1",
            "school": "University of California, Berkeley",
            "degree": "Bachelor of Science",
            "field": "Computer Science",
            "grad_date": "2020",
            "gpa": "3.8"
        }
    ],
    "certifications": [
        {
            "id": "cert-1",
            "name": "AWS Certified Solutions Architect – Associate",
            "issuer": "Amazon Web Services",
            "year": "2023"
        }
    ]
}

def builder_view(request, resume_id=None):
    """Render the split-pane resume builder."""
    if not request.session.session_key:
        request.session.save()

    active_resume = None
    initial_data = DEFAULT_STARTER_DATA
    initial_title = "My Resume"
    initial_template = "modern"
    initial_accent = "#4f46e5"

    if resume_id:
        active_resume = Resume.objects.filter(id=resume_id).first()
        if active_resume:
            initial_data = active_resume.data or DEFAULT_STARTER_DATA
            initial_title = active_resume.title
            initial_template = active_resume.template
            initial_accent = active_resume.accent_color

    analysis_id = request.GET.get('analysis_id')
    if analysis_id and not active_resume:
        analysis = Analysis.objects.filter(id=analysis_id).first()
        if analysis:
            initial_title = f"{analysis.title} (Draft)"
            contact = analysis.result.get('detected_contact', {})
            initial_data = dict(DEFAULT_STARTER_DATA)
            initial_data['personal'] = dict(DEFAULT_STARTER_DATA['personal'])
            if contact.get('email'):
                initial_data['personal']['email'] = contact['email']
            if contact.get('phone'):
                initial_data['personal']['phone'] = contact['phone']

    context = {
        'initial_data_json': json.dumps(initial_data),
        'initial_title': initial_title,
        'initial_template': initial_template,
        'initial_accent': initial_accent,
        'resume_id': str(active_resume.id) if active_resume else '',
    }
    return render(request, 'builder/builder.html', context)

@require_POST
def api_save_resume(request):
    """Save or update structured resume data in DB."""
    if not request.session.session_key:
        request.session.save()
    session_key = request.session.session_key

    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        return JsonResponse({'success': False, 'error': 'Invalid JSON body'}, status=400)

    resume_id = body.get('resume_id')
    title = body.get('title', 'My Resume').strip() or 'My Resume'
    template = body.get('template', 'modern')
    accent_color = body.get('accent_color', '#4f46e5')
    data = body.get('data', {})

    if resume_id:
        resume = Resume.objects.filter(id=resume_id).first()
        if resume:
            resume.title = title
            resume.template = template
            resume.accent_color = accent_color
            resume.data = data
            if request.user.is_authenticated and not resume.user:
                resume.user = request.user
            resume.save()
            return JsonResponse({'success': True, 'resume_id': str(resume.id)})

    resume = Resume.objects.create(
        user=request.user if request.user.is_authenticated else None,
        session_key=session_key,
        title=title,
        template=template,
        accent_color=accent_color,
        data=data
    )
    return JsonResponse({'success': True, 'resume_id': str(resume.id)})

@require_POST
def api_improve_bullet(request):
    """Call Gemini to get 2-3 improved alternatives for a resume bullet or summary."""
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST

    bullet_text = body.get('bullet_text', '').strip()
    role_title = body.get('role_title', 'Software Engineer')

    if not bullet_text or len(bullet_text) < 5:
        return JsonResponse({'success': False, 'error': 'Bullet text is too short.'}, status=400)

    gemini_svc = GeminiService()
    try:
        result = gemini_svc.improve_bullet(bullet_text, role_title)
        return JsonResponse({'success': True, 'data': result})
    except Exception as e:
        return JsonResponse({'success': False, 'error': str(e)}, status=500)

@require_POST
def export_pdf_view(request):
    """Generate and return downloadable ATS-compliant PDF."""
    try:
        body = json.loads(request.body.decode('utf-8'))
    except Exception:
        body = request.POST

    resume_data = body.get('resume', {})
    template_style = body.get('template', 'modern')
    accent_color = body.get('accent_color', '#4f46e5')
    candidate_name = resume_data.get('personal', {}).get('name', 'Resume').replace(' ', '_')

    try:
        pdf_bytes = render_resume_to_pdf(resume_data, template_style, accent_color)
    except Exception as err:
        return HttpResponseBadRequest(f"PDF compilation error: {err}")

    response = HttpResponse(pdf_bytes, content_type='application/pdf')
    filename = f"{candidate_name}_Resume.pdf"
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    return response
