import uuid
from django.db import models
from django.contrib.auth.models import User

class Analysis(models.Model):
    """Stores full resume analysis results from Gemini & heuristic scoring."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name='analyses'
    )
    session_key = models.CharField(max_length=64, blank=True, db_index=True)
    title = models.CharField(max_length=255, default='Untitled Resume')
    file_name = models.CharField(max_length=255, blank=True, default='')
    source_text = models.TextField()
    text_hash = models.CharField(max_length=64, db_index=True)
    prompt_version = models.CharField(max_length=16, default='v1.2')
    overall_score = models.IntegerField(default=0)
    result = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Analyses'

    def __str__(self):
        return f"{self.title} - Score: {self.overall_score} ({self.created_at.strftime('%Y-%m-%d %H:%M')})"

class AtsCheck(models.Model):
    """Stores targeted job description optimization results."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name='ats_checks'
    )
    session_key = models.CharField(max_length=64, blank=True, db_index=True)
    job_title = models.CharField(max_length=255, default='Target Role')
    resume_text_hash = models.CharField(max_length=64, db_index=True)
    jd_hash = models.CharField(max_length=64, db_index=True)
    cache_key = models.CharField(max_length=128, db_index=True)
    resume_text = models.TextField()
    jd_text = models.TextField()
    match_score = models.IntegerField(default=0)
    result = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"ATS Check: {self.job_title} ({self.match_score}%)"
