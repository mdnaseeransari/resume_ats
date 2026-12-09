from django.urls import path
from . import views

app_name = 'analyzer'

urlpatterns = [
    path('', views.analyze_view, name='analyze'),
    path('results/<uuid:analysis_id>/', views.results_view, name='results'),
    path('optimize/', views.optimize_view, name='optimize'),
    path('api/analyze/', views.api_analyze, name='api_analyze'),
    path('api/optimize/', views.api_optimize, name='api_optimize'),
]
