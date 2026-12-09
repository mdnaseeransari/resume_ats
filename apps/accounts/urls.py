from django.urls import path
from . import views

app_name = 'accounts'

urlpatterns = [
    path('login/', views.login_view, name='login'),
    path('signup/', views.signup_view, name='signup'),
    path('logout/', views.logout_view, name='logout'),
    path('dashboard/', views.dashboard_view, name='dashboard'),
    path('settings/', views.settings_view, name='settings'),
    path('resume/<uuid:resume_id>/delete/', views.delete_resume_view, name='delete_resume'),
    path('analysis/<uuid:analysis_id>/delete/', views.delete_analysis_view, name='delete_analysis'),
]
