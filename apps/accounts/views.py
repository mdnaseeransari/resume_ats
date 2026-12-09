import json
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import login, logout, update_session_auth_hash
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.contrib.auth.forms import PasswordChangeForm
from django.contrib import messages
from django.views.decorators.http import require_POST
from django.db.models import Avg, Max

from .forms import LoginForm, SignupForm, ProfileForm
from apps.builder.models import Resume
from apps.analyzer.models import Analysis, AtsCheck

def login_view(request):
    """User login view."""
    if request.user.is_authenticated:
        return redirect('accounts:dashboard')

    if request.method == 'POST':
        form = LoginForm(request.POST)
        if form.is_valid():
            user = form.user
            login(request, user)

            # Associate session items with this user
            session_key = request.session.session_key
            if session_key:
                Resume.objects.filter(session_key=session_key, user__isnull=True).update(user=user)
                Analysis.objects.filter(session_key=session_key, user__isnull=True).update(user=user)
                AtsCheck.objects.filter(session_key=session_key, user__isnull=True).update(user=user)

            messages.success(request, f"Welcome back, {user.first_name or user.username}!")
            next_url = request.GET.get('next') or request.POST.get('next') or 'accounts:dashboard'
            return redirect(next_url)
    else:
        form = LoginForm()

    return render(request, 'accounts/login.html', {'form': form})

def signup_view(request):
    """New candidate registration view."""
    if request.user.is_authenticated:
        return redirect('accounts:dashboard')

    if request.method == 'POST':
        form = SignupForm(request.POST)
        if form.is_valid():
            username = form.cleaned_data['username']
            email = form.cleaned_data['email']
            password = form.cleaned_data['password']

            user = User.objects.create_user(username=username, email=email, password=password)
            login(request, user)

            # Associate guest items with new account
            session_key = request.session.session_key
            if session_key:
                Resume.objects.filter(session_key=session_key, user__isnull=True).update(user=user)
                Analysis.objects.filter(session_key=session_key, user__isnull=True).update(user=user)
                AtsCheck.objects.filter(session_key=session_key, user__isnull=True).update(user=user)

            messages.success(request, "Account created successfully! Welcome to ResumeIQ.")
            return redirect('accounts:dashboard')
    else:
        form = SignupForm()

    return render(request, 'accounts/signup.html', {'form': form})

def logout_view(request):
    """User logout."""
    logout(request)
    messages.success(request, "You have been logged out.")
    return redirect('core:landing')

@login_required
def dashboard_view(request):
    """User candidate dashboard with saved resumes, analysis history, and score trend chart."""
    user = request.user

    resumes = Resume.objects.filter(user=user).order_by('-updated_at')
    analyses = Analysis.objects.filter(user=user).order_by('-created_at')
    ats_checks = AtsCheck.objects.filter(user=user).order_by('-created_at')[:4]

    # Metrics
    total_resumes = resumes.count()
    total_analyses = analyses.count()
    avg_score = analyses.aggregate(avg=Avg('overall_score'))['avg']
    avg_score = round(avg_score, 1) if avg_score else 0
    highest_score = analyses.aggregate(max=Max('overall_score'))['max'] or 0

    # Trend Chart Data (Chronological)
    chronological = list(analyses.order_by('created_at'))
    trend_labels = [a.created_at.strftime('%b %d') for a in chronological]
    trend_scores = [a.overall_score for a in chronological]

    context = {
        'resumes': resumes,
        'analyses': analyses,
        'ats_checks': ats_checks,
        'total_resumes': total_resumes,
        'total_analyses': total_analyses,
        'avg_score': avg_score,
        'highest_score': highest_score,
        'trend_labels_json': json.dumps(trend_labels),
        'trend_scores_json': json.dumps(trend_scores),
    }
    return render(request, 'accounts/dashboard.html', context)

@login_required
def settings_view(request):
    """User profile and account settings with delete data safety."""
    user = request.user
    profile_form = ProfileForm(instance=user)
    password_form = PasswordChangeForm(user=user)

    if request.method == 'POST':
        action = request.POST.get('action')

        if action == 'update_profile':
            profile_form = ProfileForm(request.POST, instance=user)
            if profile_form.is_valid():
                profile_form.save()
                messages.success(request, "Profile updated successfully.")
                return redirect('accounts:settings')

        elif action == 'change_password':
            password_form = PasswordChangeForm(user=user, data=request.POST)
            if password_form.is_valid():
                user = password_form.save()
                update_session_auth_hash(request, user)
                messages.success(request, "Your password was updated successfully.")
                return redirect('accounts:settings')

        elif action == 'delete_account':
            confirm_text = request.POST.get('confirm_delete', '').strip()
            if confirm_text == 'DELETE':
                # Delete all user data
                Resume.objects.filter(user=user).delete()
                Analysis.objects.filter(user=user).delete()
                AtsCheck.objects.filter(user=user).delete()
                user.delete()
                messages.success(request, "Your account and all associated resumes have been permanently deleted.")
                return redirect('core:landing')
            else:
                messages.error(request, "Account deletion cancelled. You must type 'DELETE' to confirm.")

    context = {
        'profile_form': profile_form,
        'password_form': password_form,
    }
    return render(request, 'accounts/settings.html', context)

@login_required
@require_POST
def delete_resume_view(request, resume_id):
    """Delete a saved resume."""
    resume = get_object_or_404(Resume, id=resume_id, user=request.user)
    resume.delete()
    messages.success(request, "Resume deleted.")
    return redirect('accounts:dashboard')

@login_required
@require_POST
def delete_analysis_view(request, analysis_id):
    """Delete an analysis report."""
    analysis = get_object_or_404(Analysis, id=analysis_id, user=request.user)
    analysis.delete()
    messages.success(request, "Analysis report deleted.")
    return redirect('accounts:dashboard')
