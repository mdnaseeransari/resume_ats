from django.test import TestCase, Client
from django.urls import reverse
from apps.analyzer.models import Analysis, AtsCheck
from services.gemini import PROMPT_VERSION

class AnalyzerViewAndCacheTests(TestCase):
    """View and caching integration tests for Resume Analyzer and ATS Optimizer."""

    def setUp(self):
        self.client = Client()
        self.sample_resume = """Alex Rivera
        Senior Full Stack Engineer with experience in Python, Django, PostgreSQL, Docker, and AWS.
        Architected 12 microservices serving 1M daily requests, cutting response latency by 35%.
        Graduated with B.S. in Computer Science from UC Berkeley."""
        self.sample_jd = """Looking for a Senior Software Engineer with deep proficiency in Python, Django, AWS, Docker, Kubernetes, and Redis.
        The ideal candidate will architect scalable microservices, lead code reviews, and drive continuous integration workflows."""

    def test_analyze_page_renders(self):
        response = self.client.get(reverse('analyzer:analyze'))
        self.assertEqual(response.status_code, 200)

    def test_api_analyze_and_caching(self):
        # 1. First run creates record
        response1 = self.client.post(reverse('analyzer:api_analyze'), {
            'resume_text': self.sample_resume,
            'title': 'Test Resume'
        })
        self.assertEqual(response1.status_code, 200)
        data1 = response1.json()
        self.assertTrue(data1['success'])
        self.assertFalse(data1['cached'])
        analysis_id = data1['analysis_id']

        # Verify DB entry
        self.assertTrue(Analysis.objects.filter(id=analysis_id).exists())

        # 2. Second run with same text must hit cache
        response2 = self.client.post(reverse('analyzer:api_analyze'), {
            'resume_text': self.sample_resume,
            'title': 'Test Resume'
        })
        self.assertEqual(response2.status_code, 200)
        data2 = response2.json()
        self.assertTrue(data2['success'])
        self.assertTrue(data2['cached'])
        self.assertEqual(data2['analysis_id'], analysis_id)

    def test_results_page_renders(self):
        analysis = Analysis.objects.create(
            title="Alex Rivera Report",
            source_text=self.sample_resume,
            text_hash="dummy_hash_123",
            prompt_version=PROMPT_VERSION,
            overall_score=85,
            result={
                'overall_score': 85,
                'summary_verdict': 'Solid technical candidate.',
                'sections': {
                    'impact': {'score': 88, 'feedback': 'Good metrics'},
                    'keywords': {'score': 82, 'feedback': 'Good keywords', 'matched': ['Python'], 'suggested': ['Redis']},
                    'structure': {'score': 90, 'feedback': 'Clean'},
                    'clarity': {'score': 85, 'feedback': 'Clear'},
                    'formatting': {'score': 90, 'feedback': 'ATS friendly'},
                    'length': {'score': 92, 'feedback': '1 page'}
                },
                'strengths': ['Quantifiable outcomes.'],
                'weaknesses': ['Add Kubernetes.'],
                'improvements': [{'priority': 'High', 'section': 'Experience', 'action': 'Add scale', 'reason': 'Better score'}],
                'bullet_rewrites': [{'original': 'Worked on code', 'improved': 'Engineered system scaling 30%', 'explanation': 'Better'}],
                'detected_contact': {'has_email': True, 'email': 'alex@example.com'}
            }
        )
        response = self.client.get(reverse('analyzer:results', args=[analysis.id]))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Alex Rivera Report")

    def test_optimize_page_renders(self):
        response = self.client.get(reverse('analyzer:optimize'))
        self.assertEqual(response.status_code, 200)

    def test_api_optimize_and_caching(self):
        response1 = self.client.post(reverse('analyzer:api_optimize'), {
            'resume_text': self.sample_resume,
            'jd_text': self.sample_jd
        })
        self.assertEqual(response1.status_code, 200)
        data1 = response1.json()
        self.assertTrue(data1['success'])
        self.assertFalse(data1['cached'])
        check_id = data1['check_id']

        # Verify DB record
        self.assertTrue(AtsCheck.objects.filter(id=check_id).exists())

        # Second call with identical input hits cache
        response2 = self.client.post(reverse('analyzer:api_optimize'), {
            'resume_text': self.sample_resume,
            'jd_text': self.sample_jd
        })
        self.assertEqual(response2.status_code, 200)
        data2 = response2.json()
        self.assertTrue(data2['success'])
        self.assertTrue(data2['cached'])
