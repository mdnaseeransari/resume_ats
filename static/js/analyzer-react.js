// Ultra-Fast Native React Component for Resume Analyzer (Zero Babel, Instant Load)
(function() {
  const { useState, useEffect, useRef } = React;
  const html = window.html || (window.htm ? window.htm.bind(React.createElement) : null);

  const SAMPLE_RESUME_TEXT = `ALEX RIVERA
San Francisco, CA | (555) 234-5678 | alex.rivera@email.com | linkedin.com/in/alexrivera-dev | github.com/alexrivera

PROFESSIONAL SUMMARY
Senior Full-Stack Engineer with 5+ years of experience designing and scaling distributed web applications and high-throughput microservices. Proven track record of reducing latency and optimizing cloud infrastructure across AWS and GCP.

TECHNICAL SKILLS
Languages: Python, JavaScript, TypeScript, Go, SQL
Frameworks: Django, FastAPI, React, Node.js, Next.js, Tailwind CSS
Databases & Cache: PostgreSQL, Redis, MongoDB, Elasticsearch
Cloud & DevOps: AWS (ECS, S3, RDS, Lambda), Docker, Kubernetes, CI/CD (GitHub Actions), Terraform

PROFESSIONAL EXPERIENCE
Senior Software Engineer | CloudScale Systems | 2022 - Present
- Architected 14 asynchronous RESTful API endpoints in Python/Django, handling 1.2M daily queries while cutting p99 response time by 42%.
- Optimized complex PostgreSQL query execution plans and implemented Redis caching, reducing database server CPU utilization from 85% to 32%.
- Spearheaded zero-downtime database migration for 4.5TB of user telemetry data to AWS RDS with automated failover.
- Mentored 4 junior engineers on clean architecture patterns, code reviews, and test-driven development.

Software Engineer | Nexus Interactive | 2020 - 2022
- Developed customer-facing React components with TypeScript and Redux, improving core web vitals and mobile bounce rate by 18%.
- Integrated Stripe payment gateway and webhook handlers processing over $850k in monthly recurring revenue with 99.98% reliability.
- Automated CI/CD deployment pipelines using GitHub Actions, decreasing build and test deployment cycles from 45 minutes to 7 minutes.
- Assisted with database maintenance, bug triage, and daily standup documentation.

EDUCATION
Bachelor of Science in Computer Science
University of California, Berkeley | 2016 - 2020`;

  window.SAMPLE_RESUME_TEXT = SAMPLE_RESUME_TEXT;

  function ResumeUploadApp() {
    const [tab, setTab] = useState('upload');
    const [file, setFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [pastedText, setPastedText] = useState('');
    const [title, setTitle] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingStep, setLoadingStep] = useState(0);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null);

    const loadingSteps = [
      "Validating document format...",
      "Extracting text & hierarchical sections...",
      "Running deterministic NLP keyword scans...",
      "Invoking Google Gemini scoring engine...",
      "Finalizing actionable bullet rewrites..."
    ];

    useEffect(() => {
      let interval;
      if (loading) {
        interval = setInterval(() => {
          setLoadingStep(prev => (prev < loadingSteps.length - 1 ? prev + 1 : prev));
        }, 1600);
      } else {
        setLoadingStep(0);
      }
      return () => clearInterval(interval);
    }, [loading]);

    const handleDragOver = (e) => {
      e.preventDefault();
      setIsDragging(true);
    };

    const handleDragLeave = () => {
      setIsDragging(false);
    };

    const handleDrop = (e) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        validateAndSetFile(e.dataTransfer.files[0]);
      }
    };

    const handleFileChange = (e) => {
      if (e.target.files && e.target.files[0]) {
        validateAndSetFile(e.target.files[0]);
      }
    };

    const validateAndSetFile = (f) => {
      setError(null);
      const validExts = ['.pdf', '.docx', '.txt'];
      const name = f.name.toLowerCase();
      const hasValidExt = validExts.some(ext => name.endsWith(ext));

      if (!hasValidExt) {
        setError("Please select a PDF, DOCX, or TXT resume file.");
        return;
      }
      if (f.size > 5 * 1024 * 1024) {
        setError("File exceeds 5 MB limit. Please upload a smaller file.");
        return;
      }
      setFile(f);
    };

    const handleSubmit = async (e) => {
      if (e) e.preventDefault();
      setError(null);

      const formData = new FormData();
      formData.append('csrfmiddlewaretoken', window.CSRF_TOKEN || '');

      if (tab === 'upload') {
        if (!file) {
          setError("Please select or drop a resume file first.");
          return;
        }
        formData.append('resume_file', file);
      } else {
        if (!pastedText.trim() || pastedText.trim().split(/\s+/).length < 25) {
          setError("Please paste a resume with at least 25 words.");
          return;
        }
        formData.append('resume_text', pastedText);
        formData.append('title', title.trim() || 'Pasted Resume');
      }

      setLoading(true);

      try {
        const response = await fetch('/analyze/api/analyze/', {
          method: 'POST',
          headers: {
            'X-CSRFToken': window.CSRF_TOKEN || '',
          },
          body: formData
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || "Analysis failed. Please try again.");
        }

        window.location.href = result.redirect_url;
      } catch (err) {
        setLoading(false);
        setError(err.message || "An unexpected error occurred during analysis.");
        if (window.showToast) {
          window.showToast(err.message, 'error');
        }
      }
    };

    const loadSample = () => {
      setTab('paste');
      setPastedText(SAMPLE_RESUME_TEXT);
      setTitle('Alex Rivera - Senior Full Stack Engineer');
      setError(null);
    };

    return html`
      <div className="w-full max-w-3xl mx-auto glass-panel rounded-3xl p-6 sm:p-10 shadow-2xl border border-slate-200/90 dark:border-slate-800/90 transition-all">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200/70 dark:border-slate-800/70">
          <div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 dark:text-white">
              Resume Intelligence Audit
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Upload your resume or paste plain text for instant AI scoring
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick=${() => setTab('upload')}
              className=${`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === 'upload'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Upload File
            </button>
            <button
              type="button"
              onClick=${() => setTab('paste')}
              className=${`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === 'paste'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Paste Text
            </button>
          </div>
        </div>

        ${error ? html`
          <div className="mt-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-sm flex items-start gap-3">
            <svg className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1 font-medium">${error}</div>
            <button type="button" onClick=${() => setError(null)} className="text-rose-400 hover:text-rose-600">
              &times;
            </button>
          </div>
        ` : null}

        ${tab === 'upload' ? html`
          <div className="mt-6">
            <div
              onDragOver=${handleDragOver}
              onDragLeave=${handleDragLeave}
              onDrop=${handleDrop}
              onClick=${() => fileInputRef.current && fileInputRef.current.click()}
              className=${`cursor-pointer rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all duration-200 ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40 scale-[1.01]'
                  : file
                  ? 'border-emerald-500/80 bg-emerald-50/30 dark:bg-emerald-950/20'
                  : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 hover:bg-slate-50/50 dark:hover:bg-slate-900/40'
              }`}
            >
              <input
                ref=${fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                onChange=${handleFileChange}
                className="hidden"
              />

              <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center shadow-inner mb-4">
                ${file ? html`
                  <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ` : html`
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                `}
              </div>

              ${file ? html`
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white text-base">
                    ${file.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    ${(file.size / (1024 * 1024)).toFixed(2)} MB &bull; Ready for analysis
                  </p>
                  <span className="inline-block mt-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
                    Click to replace file
                  </span>
                </div>
              ` : html`
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900 dark:text-white text-base">
                    Drag & drop your resume here, or <span className="text-indigo-600 dark:text-indigo-400">browse</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Supports PDF, DOCX, or TXT (Max 5 MB)
                  </p>
                </div>
              `}
            </div>
          </div>
        ` : html`
          <div className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Resume Title / Role Target
              </label>
              <input
                type="text"
                value=${title}
                onChange=${(e) => setTitle(e.target.value)}
                placeholder="e.g. Senior Frontend Engineer - 2025"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Resume Plain Text
                </label>
                <button
                  type="button"
                  onClick=${loadSample}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Paste sample resume
                </button>
              </div>
              <textarea
                rows="11"
                value=${pastedText}
                onChange=${(e) => setPastedText(e.target.value)}
                placeholder="Paste full resume text here including Summary, Work Experience, Skills, and Education..."
                className="w-full p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
              ></textarea>
            </div>
          </div>
        `}

        <div className="mt-8 pt-6 border-t border-slate-200/70 dark:border-slate-800/70 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick=${loadSample}
            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            ⚡ Don't have a file ready? Try sample resume
          </button>

          <button
            type="button"
            disabled=${loading || (tab === 'upload' && !file) || (tab === 'paste' && !pastedText.trim())}
            onClick=${handleSubmit}
            className=${`w-full sm:w-auto px-8 py-3.5 rounded-2xl text-sm font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
              loading || (tab === 'upload' && !file) || (tab === 'paste' && !pastedText.trim())
                ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed shadow-none'
                : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-indigo-500/25 active:scale-95'
            }`}
          >
            ${loading ? html`
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>${loadingSteps[loadingStep]}</span>
            ` : html`
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>Analyze Resume Now</span>
            `}
          </button>
        </div>

      </div>
    `;
  }

  window.handleCopyBullet = function(text, index) {
    navigator.clipboard.writeText(text).then(() => {
      if (window.showToast) {
        window.showToast("Improved bullet copied to clipboard!", "success");
      }
    });
  };

  function mount() {
    const uploadRoot = document.getElementById('resume-upload-root');
    if (uploadRoot && html) {
      ReactDOM.createRoot(uploadRoot).render(html`<${ResumeUploadApp} />`);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
