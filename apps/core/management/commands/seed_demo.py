"""Management command to seed realistic demo data for ResumeIQ."""
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from apps.builder.models import Resume
from apps.analyzer.models import Analysis, AtsCheck
from services.scoring import compute_text_hash, compute_cache_key

SAMPLE_RESUME_TEXT = """ALEX RIVERA
San Francisco, CA | (555) 234-5678 | alex.rivera@email.com | linkedin.com/in/alexrivera-dev | github.com/alexrivera

PROFESSIONAL SUMMARY
Senior Full-Stack Engineer with 5+ years of experience designing and scaling distributed web applications and high-throughput microservices. Proven track record of reducing latency and optimizing cloud infrastructure across AWS and GCP.

TECHNICAL SKILLS
Languages: Python, JavaScript, TypeScript, Go, SQL, HTML/CSS
Frameworks: Django, FastAPI, React, Node.js, Next.js, Tailwind CSS
Databases & Cache: PostgreSQL, Redis, MongoDB, Elasticsearch
Cloud & DevOps: AWS (ECS, S3, RDS, Lambda), Docker, Kubernetes, CI/CD (GitHub Actions), Terraform

PROFESSIONAL EXPERIENCE
Senior Software Engineer | CloudScale Systems | 2022 - Present
- Architected 14 asynchronous RESTful API endpoints in Python/Django, handling 1.2M daily queries while cutting p99 response time by 42%.
- Optimized complex PostgreSQL query execution plans and implemented Redis caching, reducing database server CPU utilization from 85% to 32%.
- Spearheaded zero-downtime database migration for 4.5TB of user telemetry data to AWS RDS with automated failover.
- Mentored 4 junior engineers on clean architecture patterns, code reviews, and test-driven development.

Software Engineer | Nexus Interactive | 2020 - 2022
- Developed customer-facing React components with TypeScript and Redux, improving core web vitals and mobile bounce rate by 18%.
- Integrated Stripe payment gateway and webhook handlers processing over $850k in monthly recurring revenue with 99.98% reliability.
- Automated CI/CD deployment pipelines using GitHub Actions, decreasing build and test deployment cycles from 45 to 7 minutes.

EDUCATION
Bachelor of Science in Computer Science | University of California, Berkeley | 2016 - 2020 (GPA: 3.8)

CERTIFICATIONS
AWS Certified Solutions Architect – Associate (2023)"""

SAMPLE_JD_TEXT = """SENIOR FULL-STACK ENGINEER (PYTHON / REACT / AWS)
Fintech Core Infrastructure Team | San Francisco, CA

About the Role:
We are looking for a Senior Full-Stack Engineer to lead the architecture of our global payment ingestion pipelines. You will collaborate cross-functionally with product, security, and data teams to build resilient financial services.

Key Requirements:
- 5+ years of software engineering experience building distributed systems in production.
- Strong proficiency in Python (Django or FastAPI) and TypeScript (React, Next.js).
- Deep experience with relational databases (PostgreSQL) and caching architectures (Redis).
- Hands-on expertise with cloud infrastructure on AWS (ECS, Lambda, S3, RDS) and Docker.
- Experience building automated CI/CD pipelines and orchestrating Kubernetes clusters.
- Demonstrated background in query optimization, database migrations, and microservices.
- Excellent communication, code review discipline, and mentorship of junior engineers."""

class Command(BaseCommand):
    help = "Seed realistic demo candidate account with built resumes and analysis records."

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE("Seeding demo data for ResumeIQ..."))

        # 1. Create or get Demo User
        demo_user, created = User.objects.get_or_create(
            username='demo',
            defaults={
                'email': 'demo@resumeiq.com',
                'first_name': 'Alex',
                'last_name': 'Rivera',
                'is_staff': True,
                'is_superuser': True
            }
        )
        if created or not demo_user.check_password('demo123456'):
            demo_user.set_password('demo123456')
            demo_user.save()
            self.stdout.write(self.style.SUCCESS("Created demo user: demo / demo123456 (demo@resumeiq.com)"))

        # 2. Seed Built Resumes
        resumes_data = [
            {
                'title': 'Senior Full-Stack Engineer (AWS / Python)',
                'template': 'modern',
                'accent_color': '#4f46e5',
            },
            {
                'title': 'Backend Systems Specialist (Classic ATS)',
                'template': 'classic',
                'accent_color': '#334155',
            },
            {
                'title': 'Startup Generalist (Minimalist)',
                'template': 'minimal',
                'accent_color': '#059669',
            }
        ]

        from apps.builder.views import DEFAULT_STARTER_DATA
        for item in resumes_data:
            Resume.objects.get_or_create(
                user=demo_user,
                title=item['title'],
                defaults={
                    'template': item['template'],
                    'accent_color': item['accent_color'],
                    'data': DEFAULT_STARTER_DATA
                }
            )

        # 3. Seed Analysis Records for Score Progression Chart
        text_hash = compute_text_hash(SAMPLE_RESUME_TEXT)

        analysis_samples = [
            (68, "Initial Draft - Alex Rivera", "2025-10-15"),
            (76, "Revised Metrics - Alex Rivera", "2025-10-22"),
            (84, "ATS Optimized - Alex Rivera", "2025-11-01"),
            (92, "Final Production - Senior Staff", "2025-11-15")
        ]

        for score, title, _ in analysis_samples:
            analysis_result = {
                "overall_score": score,
                "summary_verdict": f"Top-tier technical resume with a score of {score}/100. Excellent use of Google XYZ formula across core bullets.",
                "sections": {
                    "impact": {"score": min(98, score + 2), "feedback": "Strong quantifiable metrics (latency, scale, revenue)."},
                    "clarity": {"score": min(95, score + 4), "feedback": "Punchy active verbs with zero filler phrasing."},
                    "formatting": {"score": 96, "feedback": "Single column ATS compliant format."},
                    "keywords": {
                        "score": score,
                        "feedback": "Dense technical skill alignment with modern cloud microservices.",
                        "matched": ["Python", "Django", "PostgreSQL", "Redis", "Docker", "AWS"],
                        "suggested": ["Kubernetes", "Prometheus", "Kafka"]
                    },
                    "structure": {"score": min(96, score + 3), "feedback": "Standard reverse-chronological order."},
                    "length": {"score": 94, "feedback": "Single page density ideal for 5 years experience.", "page_estimate": 1}
                },
                "strengths": [
                    "High density of measurable accomplishments (42% latency cut, $850k MRR).",
                    "Strong leadership and mentorship signals with junior engineer guidance.",
                    "Clean technical categorization distinguishing languages from cloud orchestration."
                ],
                "weaknesses": [
                    "Can highlight distributed event streaming tools like Kafka in earlier roles.",
                    "Add explicit references to automated testing code coverage."
                ],
                "improvements": [
                    {"priority": "High", "section": "Experience", "action": "Highlight container orchestration experience with Kubernetes.", "reason": "High frequency keyword in senior engineering specs."},
                    {"priority": "Medium", "section": "Summary", "action": "Add target role headline directly under name.", "reason": "Increases recruiter skim recognition."}
                ],
                "bullet_rewrites": [
                    {
                        "original": "Worked on backend microservices and database queries.",
                        "improved": "Architected 14 asynchronous RESTful API endpoints in Python/Django, handling 1.2M daily queries while cutting p99 response time by 42%.",
                        "explanation": "Embeds Google XYZ framework with exact request volume and performance outcome."
                    }
                ],
                "detected_contact": {
                    "email": "alex.rivera@email.com",
                    "has_email": True,
                    "phone": "(555) 234-5678",
                    "has_phone": True,
                    "has_linkedin": True,
                    "has_github": True,
                    "has_experience": True,
                    "has_skills": True,
                    "has_education": True
                }
            }

            Analysis.objects.get_or_create(
                user=demo_user,
                title=title,
                defaults={
                    'file_name': 'alex_rivera_resume.pdf',
                    'source_text': SAMPLE_RESUME_TEXT,
                    'text_hash': f"{text_hash}_{score}",
                    'prompt_version': 'v1.2',
                    'overall_score': score,
                    'result': analysis_result
                }
            )

        # 4. Seed ATS Check Record
        ats_cache_key = compute_cache_key(SAMPLE_RESUME_TEXT, SAMPLE_JD_TEXT, 'v1.2')
        AtsCheck.objects.get_or_create(
            user=demo_user,
            cache_key=ats_cache_key,
            defaults={
                'job_title': 'Senior Full-Stack Engineer (Fintech)',
                'resume_text_hash': text_hash,
                'jd_hash': compute_text_hash(SAMPLE_JD_TEXT),
                'resume_text': SAMPLE_RESUME_TEXT,
                'jd_text': SAMPLE_JD_TEXT,
                'match_score': 88,
                'result': {
                    'match_score': 88,
                    'role_title': 'Senior Full-Stack Engineer',
                    'verdict': 'High 88% ATS alignment with Fintech Core Infrastructure role. Excellent match on Python, PostgreSQL, and AWS.',
                    'matched_keywords': ['python', 'django', 'react', 'postgresql', 'redis', 'aws', 'docker', 'ci/cd', 'microservices'],
                    'missing_hard_skills': ['kubernetes', 'kafka'],
                    'missing_tools': ['prometheus', 'datadog'],
                    'missing_soft_skills': ['cross-functional collaboration'],
                    'keyword_density_insights': ['Key technologies appear in work experience descriptions rather than just a skills list.'],
                    'tailored_summary': 'Senior Full-Stack Engineer with 5+ years of experience designing and scaling resilient financial infrastructure in Python, PostgreSQL, and AWS.',
                    'tailored_bullets': [
                        {
                            'original': 'Developed backend services and fixed bugs for user dashboard.',
                            'rewritten': 'Architected 14 asynchronous RESTful API endpoints in Python/Django, handling 1.2M daily transactions while cutting p99 response time by 42%.',
                            'alignment_reason': 'Directly demonstrates ability to handle high-throughput financial pipelines.'
                        }
                    ],
                    'formatting_warnings': ['100% single-column clean format: fully ATS compatible.']
                }
            }
        )

        self.stdout.write(self.style.SUCCESS("Successfully seeded demo data: 1 user, 3 built resumes, 4 diagnostic scans, 1 ATS check."))
