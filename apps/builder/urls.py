from django.urls import path
from . import views

app_name = 'builder'

urlpatterns = [
    path('', views.builder_view, name='builder'),
    path('edit/<uuid:resume_id>/', views.builder_view, name='builder_edit'),
    path('export/pdf/', views.export_pdf_view, name='export_pdf'),
    path('api/improve-bullet/', views.api_improve_bullet, name='api_improve_bullet'),
    path('api/save/', views.api_save_resume, name='api_save'),
]
