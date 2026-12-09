from django.test import TestCase, Client
from django.urls import reverse
import json
from apps.builder.models import Resume

class BuilderViewTests(TestCase):
    """View and export tests for the Resume Builder."""

    def setUp(self):
        self.client = Client()
        self.sample_data = {
            "personal": {
                "name": "Alex Rivera",
                "email": "alex@example.com",
                "phone": "555-1234",
                "location": "San Francisco, CA"
            },
            "summary": "Experienced Full Stack Engineer with strong cloud fundamentals.",
            "experience": [
                {
                    "title": "Software Engineer",
                    "company": "Tech Corp",
                    "start_date": "2022",
                    "end_date": "Present",
                    "bullets": ["Engineered high-throughput microservices."]
                }
            ],
            "skills": [{"category": "Languages", "items": "Python, Go, TypeScript"}],
            "education": [{"school": "UC Berkeley", "degree": "B.S. in CS", "grad_date": "2020"}]
        }

    def test_builder_page_renders(self):
        response = self.client.get(reverse('builder:builder'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "resume-builder-root")

    def test_api_save_resume(self):
        payload = {
            'title': 'Senior Engineer Resume',
            'template': 'modern',
            'accent_color': '#4f46e5',
            'data': self.sample_data
        }
        response = self.client.post(
            reverse('builder:api_save'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        resume_id = data['resume_id']
        self.assertTrue(Resume.objects.filter(id=resume_id).exists())

    def test_api_improve_bullet(self):
        payload = {
            'bullet_text': 'Worked on backend APIs and fixed bugs.',
            'role_title': 'Backend Developer'
        }
        response = self.client.post(
            reverse('builder:api_improve_bullet'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        self.assertIn('suggestions', data['data'])

    def test_export_pdf_view(self):
        payload = {
            'resume': self.sample_data,
            'template': 'modern',
            'accent_color': '#4f46e5'
        }
        response = self.client.post(
            reverse('builder:export_pdf'),
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'application/pdf')
        self.assertTrue(len(response.content) > 100)
