from django.contrib import admin
from .models import Resume

@admin.register(Resume)
class ResumeAdmin(admin.ModelAdmin):
    list_display = ('title', 'template', 'accent_color', 'user', 'session_key', 'updated_at')
    search_fields = ('title', 'user__username', 'user__email')
    list_filter = ('template', 'updated_at')
