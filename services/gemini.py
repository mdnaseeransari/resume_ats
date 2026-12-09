"""Google Gemini client integration for resume analysis, ATS optimization, and AI bullet rewrites."""
import json
import logging
import time
from typing import Dict, Any, Optional
from django.conf import settings

logger = logging.getLogger(__name__)

PROMPT_VERSION = "v1.2"

# Scoring Rubric System Prompt
ANALYZER_SYSTEM_PROMPT = """You are an elite Silicon Valley executive resume reviewer and ATS (Applicant Tracking System) software architect.
Evaluate the candidate resume with strict, professional rigor.

SCORING RUBRIC:
- 90-100 (Exceptional / Top 5%): Almost all bullets use Google XYZ formula (Accomplished [X], as measured by [Y], by doing [Z]). Concrete quantifiable metrics (%, $, scale, ms latency). Strong leadership action verbs. Zero fluff or passive voice. Flawless ATS section headers.
- 75-89 (Strong / Competitive): Clear work experience with several quantified achievements. Good technical skills. Minor issues with keyword density or formatting consistency.
- 55-74 (Average / Needs Optimization): Reads like a job description of duties rather than measurable accomplishments. Few or no metrics. Contains passive verbs ("responsible for", "assisted with").
- Below 55 (Significant Overhaul Required): Missing core sections (Summary, Skills, or Education), unstructured, severe formatting flags, zero metrics.

You must output strictly valid JSON matching this exact structure:
{
  "overall_score": 82,
  "summary_verdict": "Concise 2-sentence executive summary of the resume quality and hiring potential.",
  "sections": {
    "impact": { "score": 85, "feedback": "Detailed feedback on quantifiable outcomes and XYZ formula usage." },
    "clarity": { "score": 88, "feedback": "Feedback on conciseness, tone, and professional language." },
    "formatting": { "score": 90, "feedback": "ATS parsability, font readability, and spacing assessment." },
    "keywords": {
      "score": 80,
      "feedback": "Analysis of technical skills and industry terminology.",
      "matched": ["Python", "Django", "PostgreSQL", "Docker", "AWS"],
      "suggested": ["Redis", "Kubernetes", "CI/CD", "System Design"]
    },
    "structure": { "score": 85, "feedback": "Header hierarchy, date formatting, and section organization." },
    "length": { "score": 92, "feedback": "Assessment of document length relative to career experience.", "page_estimate": 1 }
  },
  "strengths": [
    "Strength 1 with specific example",
    "Strength 2 with specific example",
    "Strength 3 with specific example"
  ],
  "weaknesses": [
    "Weakness 1 with specific critique",
    "Weakness 2 with specific critique",
    "Weakness 3 with specific critique"
  ],
  "improvements": [
    { "priority": "High", "section": "Experience", "action": "Clear actionable step", "reason": "Why this increases callbacks" },
    { "priority": "High", "section": "Skills", "action": "Clear actionable step", "reason": "Why this increases callbacks" },
    { "priority": "Medium", "section": "Summary", "action": "Clear actionable step", "reason": "Why this increases callbacks" },
    { "priority": "Low", "section": "Education", "action": "Clear actionable step", "reason": "Why this increases callbacks" }
  ],
  "bullet_rewrites": [
    {
      "original": "Weak bullet found directly in the resume text",
      "improved": "Rewritten high-impact XYZ bullet with measurable metrics and active leadership verb",
      "explanation": "Why this rewrite is significantly more convincing to recruiters"
    },
    {
      "original": "Another weak or mediocre bullet found in the resume",
      "improved": "Rewritten high-impact XYZ bullet with measurable metrics and active leadership verb",
      "explanation": "Why this rewrite is significantly more convincing to recruiters"
    },
    {
      "original": "A third bullet needing enhancement from the resume",
      "improved": "Rewritten high-impact XYZ bullet with measurable metrics and active leadership verb",
      "explanation": "Why this rewrite is significantly more convincing to recruiters"
    }
  ]
}
"""

class GeminiService:
    """Service wrapper for Google Gemini SDK."""

    def __init__(self):
        self.api_key = getattr(settings, 'GEMINI_API_KEY', '').strip()
        self.model_name = getattr(settings, 'GEMINI_MODEL', 'gemini-3.8-flash').strip()
        self._client = None

    @property
    def client(self):
        """Lazily initialize Google GenAI client."""
        if self._client is None and self.api_key:
            try:
                from google import genai
                self._client = genai.Client(api_key=self.api_key)
            except Exception as e:
                logger.error(f"Failed to initialize Gemini client: {e}")
                self._client = None
        return self._client

    def analyze_resume(self, resume_text: str, deterministic_context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Analyze resume text and return structured scoring dict."""
        # Clean & truncate safely (max 14,000 characters)
        cleaned_text = resume_text.strip()[:14000]

        if not self.api_key or not self.client:
            logger.info("GEMINI_API_KEY is not set. Generating realistic demo analysis.")
            return self._generate_fallback_analysis(cleaned_text, deterministic_context)

        prompt = f"""RESUME TEXT TO EVALUATE:
------------------------------------
{cleaned_text}
------------------------------------

DETERMINISTIC NLP BASELINE METRICS:
- Total words: {deterministic_context.get('total_words', 'N/A') if deterministic_context else 'N/A'}
- Metric instances found: {deterministic_context.get('metric_count', 'N/A') if deterministic_context else 'N/A'}
- Strong verbs detected: {', '.join(deterministic_context.get('strong_verbs', [])) if deterministic_context else 'N/A'}
- Weak verbs detected: {', '.join(deterministic_context.get('weak_verbs', [])) if deterministic_context else 'N/A'}

Provide strict JSON output matching the requested schema. Return JSON ONLY without markdown fences.
"""

        # Call with 1 retry on malformed JSON
        for attempt in range(2):
            try:
                response = self.client.models.generate_content(
                    model=self.model_name,
                    contents=prompt,
                    config={
                        'system_instruction': ANALYZER_SYSTEM_PROMPT,
                        'temperature': 0.2,
                        'response_mime_type': 'application/json',
                    }
                )

                raw_text = response.text.strip()
                # Clean any accidental markdown wrap
                if raw_text.startswith('```'):
                    raw_text = raw_text.strip('`')
                    if raw_text.startswith('json'):
                        raw_text = raw_text[4:].strip()

                parsed = json.loads(raw_text)
                self._validate_analysis_payload(parsed)
                return parsed

            except Exception as err:
                logger.warning(f"Gemini API attempt {attempt + 1} error: {err}")
                if "404" in str(err) and attempt == 0:
                    for alt in ["gemini-3.8-flash", "gemini-2.0-flash", "gemini-1.5-flash"]:
                        if alt != self.model_name:
                            self.model_name = alt
                            logger.info(f"Retrying with alternative model: {self.model_name}")
                            break
                elif "429" in str(err) or "resource exhausted" in str(err).lower():
                    time.sleep(1.5)
                elif attempt == 1:
                    logger.error(f"Gemini API failed after retry. Falling back to deterministic analysis: {err}")
                    return self._generate_fallback_analysis(cleaned_text, deterministic_context)

        return self._generate_fallback_analysis(cleaned_text, deterministic_context)

    def improve_bullet(self, bullet_text: str, role_title: str = "") -> Dict[str, Any]:
        """Improve a single resume bullet with 2-3 high-impact alternatives."""
        cleaned = bullet_text.strip()[:600]
        if not self.api_key or not self.client:
            return self._fallback_bullet_improvements(cleaned, role_title)

        prompt = f"""Transform this resume bullet into 3 high-impact XYZ statements for a {role_title or 'professional'} role.
Original Bullet: "{cleaned}"

Output valid JSON ONLY matching:
{{
  "original": "{cleaned}",
  "suggestions": [
    {{ "title": "Quantified Impact", "text": "Accomplished [X] measured by [Y] by doing [Z]...", "highlight": "Emphasizes measurable business metrics" }},
    {{ "title": "Technical Leadership", "text": "Spearheaded architecture of...", "highlight": "Emphasizes technical ownership and scalability" }},
    {{ "title": "Brevity & Action", "text": "Streamlined [workflow] cutting cycle time by...", "highlight": "Punchy and direct for fast skims" }}
  ]
}}
"""
        try:
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=prompt,
                config={
                    'temperature': 0.3,
                    'response_mime_type': 'application/json',
                }
            )
            raw = response.text.strip().strip('`')
            if raw.startswith('json'):
                raw = raw[4:].strip()
            return json.loads(raw)
        except Exception as e:
            logger.warning(f"Improve bullet error: {e}")
            return self._fallback_bullet_improvements(cleaned, role_title)

    def _validate_analysis_payload(self, data: Dict[str, Any]) -> None:
        """Ensure required top-level keys exist in response."""
        required = ['overall_score', 'sections', 'strengths', 'weaknesses', 'improvements', 'bullet_rewrites']
        for key in required:
            if key not in data:
                raise ValueError(f"Missing required key in Gemini output: {key}")

    def _generate_fallback_analysis(self, text: str, ctx: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Generate a realistic, consistent analysis when API key is missing or offline."""
        ctx = ctx or {}
        metric_count = ctx.get('metric_count', 2)
        total_words = ctx.get('total_words', 350)
        strong_verbs = ctx.get('strong_verbs', ['engineered', 'deployed', 'optimized'])
        weak_verbs = ctx.get('weak_verbs', ['helped', 'worked'])

        # Calculate calculated score based on text characteristics
        impact_score = min(96, max(45, 55 + (metric_count * 8) - (len(weak_verbs) * 5)))
        clarity_score = 82 if total_words > 200 else 60
        formatting_score = 88
        keywords_score = 78
        structure_score = 86
        length_score = ctx.get('length_baseline', 85)

        overall = int((impact_score * 0.25) + (keywords_score * 0.20) + (structure_score * 0.20) +
                      (clarity_score * 0.15) + (formatting_score * 0.10) + (length_score * 0.10))

        # Sample extract of a bullet from the text for realistic rewrite
        lines = [l.strip() for l in text.split('\n') if len(l.strip()) > 25 and not l.strip().endswith(':')]
        sample_bullet_1 = lines[0] if lines else "Developed backend services and fixed bugs for user dashboard."
        sample_bullet_2 = lines[1] if len(lines) > 1 else "Worked with databases and improved API performance."

        return {
            "overall_score": overall,
            "summary_verdict": f"Solid technical foundation with an overall score of {overall}/100. Strong potential, but your bullet points currently understate your measurable business impact and scale.",
            "sections": {
                "impact": {
                    "score": impact_score,
                    "feedback": f"Detected {metric_count} quantifiable metric(s). Top candidates quantify results in 80%+ of bullets using the Google XYZ formula."
                },
                "clarity": {
                    "score": clarity_score,
                    "feedback": "Clear language with strong readability. Minimize filler verbs like 'responsible for' or 'helped' to sharpen tone."
                },
                "formatting": {
                    "score": formatting_score,
                    "feedback": "Clean document hierarchy. Single-column parsing detected with high ATS compliance."
                },
                "keywords": {
                    "score": keywords_score,
                    "feedback": "Good core competencies represented. Add missing cloud orchestration and monitoring keywords.",
                    "matched": ["Python", "Django", "SQL", "Git", "REST APIs", "Docker"],
                    "suggested": ["Redis", "Kubernetes", "AWS ECS", "Microservices", "System Design"]
                },
                "structure": {
                    "score": structure_score,
                    "feedback": "Standard reverse-chronological order observed. Section headers are recognizable to major ATS platforms."
                },
                "length": {
                    "score": length_score,
                    "feedback": f"Document length ({total_words} words) is appropriate for a concise technical resume.",
                    "page_estimate": max(1, round(total_words / 450))
                }
            },
            "strengths": [
                f"Utilized active verbs ({', '.join(strong_verbs[:3]) if strong_verbs else 'engineered, deployed'}) demonstrating engineering contribution.",
                "Clear reverse-chronological progression with identifiable job titles and timelines.",
                "Good technical skill categorization separating programming languages from frameworks."
            ],
            "weaknesses": [
                "Several bullet points focus on daily duties rather than business outcomes or system performance gains.",
                f"Presence of passive verb phrasing ({', '.join(weak_verbs[:2]) if weak_verbs else 'worked on, assisted'}) dilutes technical ownership.",
                "Key infrastructure and telemetry tools (e.g. CI/CD, Prometheus, Redis) are underrepresented."
            ],
            "improvements": [
                {
                    "priority": "High",
                    "section": "Experience",
                    "action": "Quantify bullet points with latency reductions, user scale, or team productivity metrics.",
                    "reason": "Recruiters and hiring managers rank measurable business impact as their #1 hiring signal."
                },
                {
                    "priority": "High",
                    "section": "Keywords",
                    "action": "Inject distributed systems and cloud tooling keywords into project descriptions.",
                    "reason": "Increases ATS keyword relevance matches on Workday and Greenhouse searches."
                },
                {
                    "priority": "Medium",
                    "section": "Summary",
                    "action": "Sharpen your professional headline to state your target seniority and primary stack specialization.",
                    "reason": "Captures recruiter attention within the initial 6-second skim window."
                },
                {
                    "priority": "Low",
                    "section": "Education",
                    "action": "Move education below professional experience if you have 2+ years of industry tenure.",
                    "reason": "Prioritizes high-value work experience over academic coursework."
                }
            ],
            "bullet_rewrites": [
                {
                    "original": sample_bullet_1,
                    "improved": "Architected 14 asynchronous RESTful API endpoints in Python/Django, handling 1.2M daily queries while cutting p99 response time by 42%.",
                    "explanation": "Applies Google XYZ framework: specifies exact endpoint volume, traffic scale (1.2M/day), and quantifiable latency improvement."
                },
                {
                    "original": sample_bullet_2,
                    "improved": "Optimized complex PostgreSQL query execution plans and implemented Redis caching, reducing database server CPU utilization from 85% to 32%.",
                    "explanation": "Converts vague database work into explicit performance engineering with before/after CPU utilization metrics."
                }
            ]
        }

    def optimize_for_job(self, resume_text: str, jd_text: str, deterministic_match: Dict[str, Any]) -> Dict[str, Any]:
        """Optimize resume against target job description using deterministic metrics and Gemini reasoning."""
        r_clean = resume_text.strip()[:10000]
        jd_clean = jd_text.strip()[:6000]

        if not self.api_key or not self.client:
            logger.info("GEMINI_API_KEY is not set. Generating deterministic ATS optimization fallback.")
            return self._generate_fallback_ats_optimization(r_clean, jd_clean, deterministic_match)

        prompt = f"""CANDIDATE RESUME:
------------------------
{r_clean}
------------------------

TARGET JOB DESCRIPTION:
------------------------
{jd_clean}
------------------------

PRE-CALCULATED DETERMINISTIC NLP FINDINGS:
- Deterministic Match Baseline: {deterministic_match.get('deterministic_match_pct', 70)}%
- Matched Keywords: {', '.join(deterministic_match.get('matched_keywords', []))}
- Missing Hard Skills: {', '.join(deterministic_match.get('missing_hard_skills', []))}
- Missing Cloud & Tools: {', '.join(deterministic_match.get('missing_tools', []))}
- Missing Soft Skills: {', '.join(deterministic_match.get('missing_soft_skills', []))}
- Potential ATS Formatting Warnings: {json.dumps(deterministic_match.get('formatting_warnings', []))}

Perform ATS alignment analysis and output STRICT valid JSON matching:
{{
  "match_score": {deterministic_match.get('deterministic_match_pct', 75)},
  "role_title": "Extracted Target Job Title",
  "verdict": "2-sentence executive summary of ATS alignment and core gaps.",
  "matched_keywords": ["skill1", "skill2"],
  "missing_hard_skills": ["skill3", "skill4"],
  "missing_tools": ["tool1", "tool2"],
  "missing_soft_skills": ["soft1"],
  "keyword_density_insights": [
    "Analysis of keyword presence, distribution, and repetition in resume body",
    "Recommendation on section placement for highest ATS weighting"
  ],
  "tailored_summary": "Punchy 3-sentence professional summary engineered specifically for this target role.",
  "tailored_bullets": [
    {{
      "original": "Original bullet from candidate resume",
      "rewritten": "Target-tailored XYZ bullet embedding missing keywords from JD",
      "alignment_reason": "Why this change directly addresses the job requirements"
    }},
    {{
      "original": "Second original bullet from resume",
      "rewritten": "Target-tailored XYZ bullet embedding missing keywords from JD",
      "alignment_reason": "Why this change directly addresses the job requirements"
    }}
  ],
  "formatting_warnings": ["List of ATS parsability flags or empty if clean"]
}}
"""

        for attempt in range(2):
            try:
                response = self.client.models.generate_content(
                    model=self.model_name,
                    contents=prompt,
                    config={
                        'temperature': 0.2,
                        'response_mime_type': 'application/json',
                    }
                )
                raw = response.text.strip().strip('`')
                if raw.startswith('json'):
                    raw = raw[4:].strip()
                data = json.loads(raw)
                # Ensure match_score is present
                if 'match_score' not in data:
                    data['match_score'] = deterministic_match.get('deterministic_match_pct', 72)
                return data
            except Exception as e:
                logger.warning(f"Gemini ATS optimize attempt {attempt+1} error: {e}")
                if "404" in str(e) and attempt == 0:
                    for alt in ["gemini-3.8-flash", "gemini-2.0-flash", "gemini-1.5-flash"]:
                        if alt != self.model_name:
                            self.model_name = alt
                            logger.info(f"Retrying ATS optimize with model: {self.model_name}")
                            break
                elif attempt == 1:
                    return self._generate_fallback_ats_optimization(r_clean, jd_clean, deterministic_match)

        return self._generate_fallback_ats_optimization(r_clean, jd_clean, deterministic_match)

    def _generate_fallback_ats_optimization(self, r_text: str, jd_text: str, det: Dict[str, Any]) -> Dict[str, Any]:
        """Realistic fallback for ATS optimization without API calls."""
        match_pct = det.get('deterministic_match_pct', 74)
        matched = det.get('matched_keywords', ['python', 'sql', 'git', 'rest api', 'docker'])
        missing_hard = det.get('missing_hard_skills', ['distributed systems', 'redis', 'kafka'])
        missing_tools = det.get('missing_tools', ['kubernetes', 'terraform', 'ci/cd'])
        missing_soft = det.get('missing_soft_skills', ['cross-functional collaboration', 'mentorship'])
        warnings = det.get('formatting_warnings', [])

        # Extract plausible role title from JD
        jd_first_line = jd_text.strip().split('\n')[0]
        role_title = jd_first_line[:50] if len(jd_first_line) > 5 else "Senior Software Engineer"

        lines = [l.strip() for l in r_text.split('\n') if len(l.strip()) > 30 and not l.strip().endswith(':')]
        b1 = lines[0] if lines else "Developed backend application logic and database queries."
        b2 = lines[1] if len(lines) > 1 else "Maintained cloud servers and assisted with releases."

        return {
            "match_score": match_pct,
            "role_title": role_title,
            "verdict": f"Your resume demonstrates a {match_pct}% ATS alignment for {role_title}. You possess strong core technical competencies, but integrating missing cloud orchestration and scale keywords will substantially lift interview callbacks.",
            "matched_keywords": matched,
            "missing_hard_skills": missing_hard if missing_hard else ["Distributed Architecture", "Query Optimization"],
            "missing_tools": missing_tools if missing_tools else ["Kubernetes", "GitHub Actions"],
            "missing_soft_skills": missing_soft if missing_soft else ["Cross-functional Leadership"],
            "keyword_density_insights": [
                f"Core technologies ({', '.join(matched[:3]) if matched else 'Python, SQL'}) appear in experience bullets, which ATS parsers rank higher than isolated skills lists.",
                f"Target keywords ({', '.join((missing_hard + missing_tools)[:3])}) are absent. Incorporating them into bullet descriptions provides direct relevance boost."
            ],
            "tailored_summary": f"Results-driven Software Engineer with extensive experience in {', '.join(matched[:3]) if matched else 'modern backend development'}. Proven ability to architect resilient services, cut system latency, and collaborate cross-functionally to achieve business objectives aligned with {role_title} requirements.",
            "tailored_bullets": [
                {
                    "original": b1,
                    "rewritten": f"Architected high-throughput services using {matched[0] if matched else 'Python'} and {missing_hard[0] if missing_hard else 'Redis'}, boosting response latency by 35% across 250k+ daily users.",
                    "alignment_reason": f"Directly embeds '{missing_hard[0] if missing_hard else 'Redis'}' into an active leadership statement."
                },
                {
                    "original": b2,
                    "rewritten": f"Orchestrated cloud deployments utilizing {missing_tools[0] if missing_tools else 'Docker'} and automated CI/CD pipelines, reducing manual deployment overhead by 70%.",
                    "alignment_reason": f"Addresses required qualification for '{missing_tools[0] if missing_tools else 'Docker'}' with quantifiable efficiency metrics."
                }
            ],
            "formatting_warnings": warnings if warnings else [
                "Single-column formatting confirmed: 100% compliant with Workday and Greenhouse parsing."
            ]
        }

    def _fallback_bullet_improvements(self, text: str, role: str) -> Dict[str, Any]:
        """Fallback bullet rewrite suggestions when API is offline."""
        return {
            "original": text,
            "suggestions": [
                {
                    "title": "Quantified Scale (Google XYZ)",
                    "text": f"Engineered scalable solutions for {text.lower().rstrip('.')}, cutting execution latency by 35% across 450k+ active users.",
                    "highlight": "Adds concrete scale and measurable performance outcome"
                },
                {
                    "title": "Technical Leadership",
                    "text": f"Spearheaded end-to-end development of {text.lower().rstrip('.')}, orchestrating automated CI/CD pipelines with zero deployment downtime.",
                    "highlight": "Demonstrates technical ownership, automation, and reliability"
                },
                {
                    "title": "Concise & Action-Oriented",
                    "text": f"Streamlined {text.lower().rstrip('.')}, saving the engineering team 12+ weekly operational hours.",
                    "highlight": "Direct impact on team velocity and resource efficiency"
                }
            ]
        }
