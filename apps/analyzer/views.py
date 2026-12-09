import json
from django.shortcuts import render, get_object_or_404, redirect
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from django.contrib import messages
from django.conf import settings

from .models import Analysis, AtsCheck
from services.parsing import validate_uploaded_file, extract_text_from_file, extract_contact_info_heuristics
from services.scoring import compute_text_hash, calculate_deterministic_metrics, deterministic_ats_keyword_match, compute_cache_key
from services.gemini import GeminiService, PROMPT_VERSION

def analyze_view(request):
    """Render the main resume analyzer page."""
    if not request.session.session_key:
        request.session.save()

    recent_analyses = []
    if request.user.is_authenticated:
        recent_analyses = Analysis.objects.filter(user=request.user).order_by('-created_at')[:3]
    elif request.session.session_key:
        recent_analyses = Analysis.objects.filter(session_key=request.session.session_key).order_by('-created_at')[:3]

    context = {
        'recent_analyses': recent_analyses,
        'has_gemini_key': bool(getattr(settings, 'GEMINI_API_KEY', '')),
    }
    return render(request, 'analyzer/upload.html', context)

@require_POST
def api_analyze(request):
    """API endpoint to receive uploaded resume file or pasted text and perform AI analysis."""
    if not request.session.session_key:
        request.session.save()
    session_key = request.session.session_key

    extracted_text = ""
    file_name = "Pasted Resume"
    title = "Resume Analysis"

    if 'resume_file' in request.FILES:
        uploaded_file = request.FILES['resume_file']
        is_valid, err_msg = validate_uploaded_file(uploaded_file, settings.MAX_UPLOAD_SIZE_BYTES)
        if not is_valid:
            return JsonResponse({'success': False, 'error': err_msg}, status=400)

        file_name = uploaded_file.name
        title = file_name.rsplit('.', 1)[0].replace('_', ' ').replace('-', ' ').title()
        try:
            extracted_text = extract_text_from_file(uploaded_file)
        except Exception as e:
            return JsonResponse({'success': False, 'error': f"Failed to parse file: {str(e)}"}, status=400)

    elif 'resume_text' in request.POST:
        extracted_text = request.POST.get('resume_text', '').strip()
        title = request.POST.get('title', 'Pasted Resume').strip() or 'Pasted Resume'

    if not extracted_text or len(extracted_text.split()) < 25:
        return JsonResponse({
            'success': False,
            'error': "Resume content is too short (minimum 25 words required for a meaningful evaluation)."
        }, status=400)

    text_hash = compute_text_hash(extracted_text)
    cached = Analysis.objects.filter(
        text_hash=text_hash,
        prompt_version=PROMPT_VERSION
    ).first()

    if cached:
        if request.user.is_authenticated and not cached.user:
            cached.user = request.user
            cached.save(update_fields=['user'])

        return JsonResponse({
            'success': True,
            'cached': True,
            'analysis_id': str(cached.id),
            'redirect_url': f"/analyze/results/{cached.id}/"
        })

    deterministic_metrics = calculate_deterministic_metrics(extracted_text)
    contact_heuristics = extract_contact_info_heuristics(extracted_text)

    gemini_svc = GeminiService()
    try:
        analysis_data = gemini_svc.analyze_resume(extracted_text, deterministic_metrics)
    except Exception as err:
        return JsonResponse({
            'success': False,
            'error': f"Analysis engine error: {str(err)}. Please try again."
        }, status=500)

    analysis_data['detected_contact'] = contact_heuristics

    analysis_obj = Analysis.objects.create(
        user=request.user if request.user.is_authenticated else None,
        session_key=session_key,
        title=title,
        file_name=file_name,
        source_text=extracted_text,
        text_hash=text_hash,
        prompt_version=PROMPT_VERSION,
        overall_score=analysis_data.get('overall_score', 75),
        result=analysis_data
    )

    return JsonResponse({
        'success': True,
        'cached': False,
        'analysis_id': str(analysis_obj.id),
        'redirect_url': f"/analyze/results/{analysis_obj.id}/"
    })

def results_view(request, analysis_id):
    """Display comprehensive resume analysis report."""
    analysis = get_object_or_404(Analysis, id=analysis_id)

    if analysis.user and request.user.is_authenticated and analysis.user != request.user:
        messages.error(request, "You do not have permission to view this analysis.")
        return redirect('analyzer:analyze')

    data = analysis.result
    sections = data.get('sections', {})
    contact = data.get('detected_contact', {})

    radar_labels = ['Impact', 'Keywords', 'Structure', 'Clarity', 'Formatting', 'Length']
    radar_scores = [
        sections.get('impact', {}).get('score', 70),
        sections.get('keywords', {}).get('score', 70),
        sections.get('structure', {}).get('score', 70),
        sections.get('clarity', {}).get('score', 70),
        sections.get('formatting', {}).get('score', 70),
        sections.get('length', {}).get('score', 70)
    ]

    context = {
        'analysis': analysis,
        'data': data,
        'sections': sections,
        'contact': contact,
        'radar_labels_json': json.dumps(radar_labels),
        'radar_scores_json': json.dumps(radar_scores),
    }
    return render(request, 'analyzer/results.html', context)

def optimize_view(request):
    """Render the ATS Job Description Optimizer page."""
    if not request.session.session_key:
        request.session.save()

    prefill_text = ""
    prefill_title = ""

    # Check if analysis_id passed in query string
    analysis_id = request.GET.get('analysis_id')
    if analysis_id:
        try:
            analysis = Analysis.objects.filter(id=analysis_id).first()
            if analysis:
                prefill_text = analysis.source_text
                prefill_title = analysis.title
        except Exception:
            pass

    # Provide list of available saved resumes for pick list
    saved_resumes = []
    if request.user.is_authenticated:
        saved_resumes = Analysis.objects.filter(user=request.user).order_by('-created_at')[:5]
    elif request.session.session_key:
        saved_resumes = Analysis.objects.filter(session_key=request.session.session_key).order_by('-created_at')[:5]

    context = {
        'prefill_text': prefill_text,
        'prefill_title': prefill_title,
        'saved_resumes': saved_resumes,
    }
    return render(request, 'optimizer/optimize.html', context)

@require_POST
def api_optimize(request):
    """Run deterministic keyword extraction and Gemini ATS optimization."""
    if not request.session.session_key:
        request.session.save()
    session_key = request.session.session_key

    resume_text = request.POST.get('resume_text', '').strip()
    jd_text = request.POST.get('jd_text', '').strip()

    # Handle file upload if provided instead of text
    if 'resume_file' in request.FILES:
        up_file = request.FILES['resume_file']
        is_valid, err = validate_uploaded_file(up_file)
        if not is_valid:
            return JsonResponse({'success': False, 'error': err}, status=400)
        try:
            resume_text = extract_text_from_file(up_file)
        except Exception as e:
            return JsonResponse({'success': False, 'error': f"File parse error: {e}"}, status=400)

    if not resume_text or len(resume_text.split()) < 15:
        return JsonResponse({'success': False, 'error': "Resume content is too short (min 15 words required)."}, status=400)

    if not jd_text or len(jd_text.split()) < 15:
        return JsonResponse({'success': False, 'error': "Job description is too short (min 15 words required)."}, status=400)

    resume_hash = compute_text_hash(resume_text)
    jd_hash = compute_text_hash(jd_text)
    cache_key = compute_cache_key(resume_text, jd_text, PROMPT_VERSION)

    # Check cache in DB
    cached = AtsCheck.objects.filter(cache_key=cache_key).first()
    if cached:
        return JsonResponse({
            'success': True,
            'cached': True,
            'data': cached.result,
            'check_id': str(cached.id)
        })

    # Run deterministic NLP match layer first
    det_match = deterministic_ats_keyword_match(resume_text, jd_text)

    # Invoke Gemini ATS Optimizer
    gemini_svc = GeminiService()
    try:
        opt_data = gemini_svc.optimize_for_job(resume_text, jd_text, det_match)
    except Exception as e:
        return JsonResponse({'success': False, 'error': f"ATS Optimizer engine error: {str(e)}"}, status=500)

    # Save to AtsCheck model
    check_obj = AtsCheck.objects.create(
        user=request.user if request.user.is_authenticated else None,
        session_key=session_key,
        job_title=opt_data.get('role_title', 'Target Role'),
        resume_text_hash=resume_hash,
        jd_hash=jd_hash,
        cache_key=cache_key,
        resume_text=resume_text,
        jd_text=jd_text,
        match_score=opt_data.get('match_score', det_match.get('deterministic_match_pct', 70)),
        result=opt_data
    )

    return JsonResponse({
        'success': True,
        'cached': False,
        'data': opt_data,
        'check_id': str(check_obj.id)
    })

