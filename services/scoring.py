"""Deterministic scoring, ATS keyword matching layer, and hashing utilities."""
import hashlib
import re
from typing import Dict, Any, List, Set

STRONG_ACTION_VERBS = {
    'architected', 'spearheaded', 'orchestrated', 'engineered', 'implemented',
    'streamlined', 'optimized', 'accelerated', 'transformed', 'delivered',
    'automated', 'championed', 'deployed', 'designed', 'established',
    'overhauled', 'scaled', 'reduced', 'increased', 'generated',
    'maximized', 'pioneered', 'executed', 'built', 'resolved', 'mentored'
}

WEAK_VERBS = {
    'helped', 'worked', 'assisted', 'handled', 'was responsible for',
    'tried', 'participated in', 'contributed to', 'involved in', 'supported'
}

STOPWORDS = {
    'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
    'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
    'between', 'both', 'but', 'by', 'could', 'did', 'do', 'does', 'doing', 'down',
    'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having',
    'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i',
    'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'me', 'more', 'most',
    'my', 'myself', 'no', 'nor', 'not', 'of', 'off', 'on', 'once', 'only', 'or',
    'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same',
    'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs',
    'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
    'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when',
    'where', 'which', 'while', 'who', 'whom', 'why', 'with', 'would', 'you', 'your',
    'yours', 'yourself', 'yourselves', 'role', 'team', 'work', 'job', 'experience',
    'years', 'requirements', 'responsibilities', 'opportunity', 'company', 'candidate'
}

# Categorized Known Tech & Career Keywords
TECH_HARD_SKILLS = {
    'python', 'javascript', 'typescript', 'java', 'golang', 'c++', 'c#', 'rust',
    'ruby', 'php', 'swift', 'kotlin', 'sql', 'nosql', 'graphql', 'html', 'css',
    'react', 'angular', 'vue', 'next.js', 'django', 'fastapi', 'flask', 'node.js',
    'express', 'spring boot', 'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch',
    'cassandra', 'dynamodb', 'microservices', 'distributed systems', 'rest api',
    'data structures', 'algorithms', 'system design', 'machine learning', 'deep learning',
    'nlp', 'llm', 'computer vision', 'data engineering', 'etl', 'pandas', 'numpy',
    'spark', 'kafka', 'hadoop', 'object oriented programming', 'concurrency'
}

TECH_TOOLS_CLOUD = {
    'aws', 'amazon web services', 'gcp', 'google cloud', 'azure', 'docker', 'kubernetes',
    'terraform', 'git', 'github', 'gitlab', 'ci/cd', 'jenkins', 'github actions',
    'linux', 'unix', 'bash', 'prometheus', 'grafana', 'datadog', 'ansible', 'helm',
    'cloudformation', 'serverless', 'lambda', 's3', 'rds', 'sqs', 'sns', 'nginx'
}

CAREER_SOFT_SKILLS = {
    'leadership', 'mentorship', 'communication', 'cross-functional', 'agile', 'scrum',
    'problem solving', 'collaboration', 'stakeholder management', 'critical thinking',
    'time management', 'code review', 'technical writing', 'adaptability'
}

CAREER_TITLES = {
    'software engineer', 'senior software engineer', 'lead engineer', 'staff engineer',
    'full stack engineer', 'full stack developer', 'backend engineer', 'frontend engineer',
    'data engineer', 'devops engineer', 'cloud architect', 'machine learning engineer',
    'engineering manager', 'tech lead'
}

def compute_text_hash(text: str) -> str:
    """Compute SHA256 hash of normalized text."""
    normalized = re.sub(r'\s+', ' ', text.strip().lower())
    return hashlib.sha256(normalized.encode('utf-8')).hexdigest()

def compute_cache_key(resume_text: str, jd_text: str = "", prompt_version: str = "v1.2") -> str:
    """Generate deterministic composite cache key."""
    combined = f"{prompt_version}:{compute_text_hash(resume_text)}:{compute_text_hash(jd_text)}"
    return hashlib.sha256(combined.encode('utf-8')).hexdigest()

def calculate_deterministic_metrics(text: str) -> Dict[str, Any]:
    """Calculate deterministic baseline metrics from resume text before AI evaluation."""
    text_lower = text.lower()
    words = text.split()
    total_words = len(words)

    metric_matches = re.findall(r'(\b\d+(\.\d+)?%|\$\d+[\d,]*(\.\d+)?[kmb]?|\b\d+x\b|\b\d+[\d,]*\+?\s*(users|clients|requests|ms|seconds|queries|dollars|tb|gb|mb|m|k)\b)', text, re.IGNORECASE)
    metric_count = len(metric_matches)

    strong_found = [verb for verb in STRONG_ACTION_VERBS if re.search(rf'\b{verb}\b', text_lower)]
    weak_found = [verb for verb in WEAK_VERBS if re.search(rf'\b{verb}\b', text_lower)]

    bullets = [line.strip() for line in text.split('\n') if re.match(r'^\s*([•\-\*]|(\d+\.))\s+', line)]
    bullet_count = len(bullets)

    impact_baseline = min(100, max(20, int((metric_count * 12) + (len(strong_found) * 8) - (len(weak_found) * 6))))

    if total_words < 180:
        length_baseline = 40
    elif 300 <= total_words <= 850:
        length_baseline = 95
    elif total_words <= 1200:
        length_baseline = 80
    else:
        length_baseline = 60

    return {
        'total_words': total_words,
        'metric_count': metric_count,
        'strong_verbs_count': len(strong_found),
        'strong_verbs': strong_found[:8],
        'weak_verbs_count': len(weak_found),
        'weak_verbs': weak_found,
        'bullet_count': bullet_count,
        'impact_baseline': impact_baseline,
        'length_baseline': length_baseline,
    }

def deterministic_ats_keyword_match(resume_text: str, jd_text: str) -> Dict[str, Any]:
    """
    Deterministic NLP layer that extracts and matches keywords from Job Description
    against the candidate resume before calling LLM.
    """
    r_lower = " " + re.sub(r'[^a-z0-9#+.]', ' ', resume_text.lower()) + " "
    jd_lower = " " + re.sub(r'[^a-z0-9#+.]', ' ', jd_text.lower()) + " "

    # 1. Identify keywords present in the JD across our categorizations
    jd_hard_skills: Set[str] = {k for k in TECH_HARD_SKILLS if f" {k} " in jd_lower}
    jd_tools: Set[str] = {k for k in TECH_TOOLS_CLOUD if f" {k} " in jd_lower}
    jd_soft: Set[str] = {k for k in CAREER_SOFT_SKILLS if f" {k} " in jd_lower}
    jd_titles: Set[str] = {k for k in CAREER_TITLES if f" {k} " in jd_lower}

    all_jd_keywords = jd_hard_skills | jd_tools | jd_soft | jd_titles

    # 2. Check presence in Resume
    matched_hard = [k for k in jd_hard_skills if f" {k} " in r_lower]
    missing_hard = [k for k in jd_hard_skills if f" {k} " not in r_lower]

    matched_tools = [k for k in jd_tools if f" {k} " in r_lower]
    missing_tools = [k for k in jd_tools if f" {k} " not in r_lower]

    matched_soft = [k for k in jd_soft if f" {k} " in r_lower]
    missing_soft = [k for k in jd_soft if f" {k} " not in r_lower]

    matched_titles = [k for k in jd_titles if f" {k} " in r_lower]
    missing_titles = [k for k in jd_titles if f" {k} " not in r_lower]

    all_matched = matched_hard + matched_tools + matched_soft + matched_titles
    total_extracted_jd = len(all_jd_keywords)

    if total_extracted_jd > 0:
        deterministic_match_pct = int((len(all_matched) / total_extracted_jd) * 100)
    else:
        # Fallback: simple token intersection
        words_in_jd = [w.strip() for w in re.findall(r'\b[a-zA-Z][a-zA-Z0-9+#.-]{2,}\b', jd_text) if w.lower() not in STOPWORDS]
        jd_tokens = set(words_in_jd[:30])
        r_tokens = set(re.findall(r'\b[a-zA-Z]{3,}\b', resume_text.lower()))
        intersect = jd_tokens.intersection(r_tokens)
        deterministic_match_pct = int((len(intersect) / max(1, len(jd_tokens))) * 100)
        all_matched = list(intersect)[:12]

    # Bound match percentage realistically (e.g. 20-98%)
    deterministic_match_pct = min(98, max(22, deterministic_match_pct))

    # 3. Detect ATS formatting hazards in resume text
    formatting_warnings = []
    if '\t' in resume_text:
        formatting_warnings.append("Tab characters detected: ATS parsers often convert tabs into unpredictable spacing.")
    if re.search(r'\|\s*\|\s*\|', resume_text):
        formatting_warnings.append("Multi-column pipes/tables detected: may cause text scrambling in older Taleo/Workday parsers.")
    if len(resume_text.split()) < 200:
        formatting_warnings.append("Resume word count is low (<200 words): ATS parsers may penalize content depth.")
    if not re.search(r'\b(experience|employment|work history)\b', r_lower):
        formatting_warnings.append("Standard 'Experience' section heading is missing or unconventional.")
    if not re.search(r'\b(education|academic)\b', r_lower):
        formatting_warnings.append("Standard 'Education' section heading is missing.")

    return {
        'deterministic_match_pct': deterministic_match_pct,
        'matched_keywords': sorted(all_matched),
        'missing_hard_skills': sorted(missing_hard),
        'missing_tools': sorted(missing_tools),
        'missing_soft_skills': sorted(missing_soft),
        'missing_titles': sorted(missing_titles),
        'total_jd_keywords_count': total_extracted_jd,
        'formatting_warnings': formatting_warnings,
    }
