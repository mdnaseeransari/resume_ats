from django.contrib import admin
from .models import Analysis, AtsCheck

@admin.register(Analysis)
class AnalysisAdmin(admin.ModelAdmin):
    list_display = ('title', 'overall_score', 'user', 'session_key', 'created_at')
    search_fields = ('title', 'source_text', 'text_hash')
    list_filter = ('created_at', 'overall_score')

@admin.register(AtsCheck)
class AtsCheckAdmin(admin.ModelAdmin):
    list_display = ('job_title', 'match_score', 'user', 'session_key', 'created_at')
    search_fields = ('job_title', 'resume_text_hash', 'jd_hash')
    list_filter = ('created_at', 'match_score')
