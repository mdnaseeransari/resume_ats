import uuid
from django.db import models
from django.contrib.auth.models import User

class Resume(models.Model):
    """Stores structured resume builder drafts and templates."""
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name='resumes'
    )
    session_key = models.CharField(max_length=64, blank=True, db_index=True)
    title = models.CharField(max_length=255, default='My Resume')
    template = models.CharField(max_length=32, default='modern')  # modern, classic, minimal
    accent_color = models.CharField(max_length=16, default='#4f46e5')
    data = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True, db_index=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.title} ({self.template})"
