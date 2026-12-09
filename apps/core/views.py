from django.shortcuts import render

def landing_view(request):
    """Render the landing page with hero, features, how it works, and FAQ."""
    return render(request, 'core/landing.html')

def about_view(request):
    """Render about/platform details page."""
    return render(request, 'core/about.html')

def privacy_view(request):
    """Render privacy policy page."""
    return render(request, 'core/privacy.html')

def terms_view(request):
    """Render terms of service page."""
    return render(request, 'core/terms.html')

def custom_404(request, exception=None):
    """Render custom 404 page."""
    return render(request, '404.html', status=404)

def custom_500(request):
    """Render custom 500 page."""
    return render(request, '500.html', status=500)
