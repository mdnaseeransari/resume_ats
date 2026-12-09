from django.conf import settings

def global_context(request):
    """Provide global context variables for all templates."""
    return {
        'APP_NAME': 'ResumeIQ',
        'APP_TAGLINE': 'AI-Powered Resume Analyzer, ATS Optimizer & Builder',
        'DEBUG': settings.DEBUG,
        'HAS_GEMINI_KEY': bool(getattr(settings, 'GEMINI_API_KEY', '')),
    }
