from django.test import TestCase, Client
from django.urls import reverse
from services.scoring import compute_text_hash, compute_cache_key, deterministic_ats_keyword_match, calculate_deterministic_metrics
from services.parsing import extract_contact_info_heuristics

class ServiceLogicTests(TestCase):
    """Unit tests for deterministic parsing, scoring, and caching algorithms."""

    def test_compute_text_hash_consistency(self):
        text1 = "Alex Rivera\nSoftware Engineer at Tech Corp"
        text2 = "  alex rivera   software engineer at tech corp  "
        self.assertEqual(compute_text_hash(text1), compute_text_hash(text2))

    def test_cache_key_generation(self):
        resume = "Python Django Developer with AWS"
        jd = "Looking for Python Django Developer"
        k1 = compute_cache_key(resume, jd, "v1.2")
        k2 = compute_cache_key(resume, jd, "v1.2")
        self.assertEqual(k1, k2)

    def test_deterministic_metrics(self):
        text = "Architected 14 microservices reducing latency by 42% for 1.2M users."
        metrics = calculate_deterministic_metrics(text)
        self.assertGreaterEqual(metrics['metric_count'], 2)
        self.assertIn('architected', metrics['strong_verbs'])

    def test_contact_info_heuristics(self):
        text = """Jane Doe
        jane.doe@example.com | (555) 123-4567 | linkedin.com/in/janedoe
        EXPERIENCE
        Senior Engineer at Company
        EDUCATION
        B.S. in Computer Science
        SKILLS
        Python, Go, Docker"""
        info = extract_contact_info_heuristics(text)
        self.assertEqual(info['email'], 'jane.doe@example.com')
        self.assertTrue(info['has_phone'])
        self.assertTrue(info['has_linkedin'])
        self.assertTrue(info['has_experience'])
        self.assertTrue(info['has_skills'])
        self.assertTrue(info['has_education'])

    def test_deterministic_ats_keyword_match(self):
        resume = "Experienced in Python, PostgreSQL, Docker, Git, and REST APIs."
        jd = "Requires Python, PostgreSQL, Docker, Kubernetes, and AWS."
        match = deterministic_ats_keyword_match(resume, jd)
        self.assertIn('python', match['matched_keywords'])
        self.assertIn('docker', match['matched_keywords'])
        self.assertIn('kubernetes', match['missing_tools'])

class CoreViewTests(TestCase):
    """Integration view tests for public core pages."""

    def setUp(self):
        self.client = Client()

    def test_landing_page(self):
        response = self.client.get(reverse('core:landing'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "ResumeIQ")

    def test_about_page(self):
        response = self.client.get(reverse('core:about'))
        self.assertEqual(response.status_code, 200)

    def test_privacy_page(self):
        response = self.client.get(reverse('core:privacy'))
        self.assertEqual(response.status_code, 200)

    def test_terms_page(self):
        response = self.client.get(reverse('core:terms'))
        self.assertEqual(response.status_code, 200)
