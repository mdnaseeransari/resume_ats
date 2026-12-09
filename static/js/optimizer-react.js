// High-Performance Native React ATS Optimizer App (Zero Babel, Instant Load)
(function() {
  const { useState, useEffect, useRef } = React;
  const html = window.html || (window.htm ? window.htm.bind(React.createElement) : null);

  const SAMPLE_JD_TEXT = `SENIOR FULL-STACK ENGINEER (PYTHON / REACT / AWS)
Fintech Core Infrastructure Team | San Francisco, CA (or Remote)

About the Role:
We are looking for a Senior Full-Stack Engineer to lead the architecture of our global payment ingestion pipelines. You will collaborate cross-functionally with product, security, and data teams to build resilient financial services.

Key Requirements:
- 5+ years of software engineering experience building distributed systems in production.
- Strong proficiency in Python (Django or FastAPI) and TypeScript (React, Next.js).
- Deep experience with relational databases (PostgreSQL) and caching architectures (Redis).
- Hands-on expertise with cloud infrastructure on AWS (ECS, Lambda, S3, RDS) and Docker.
- Experience building automated CI/CD pipelines and orchestrating Kubernetes clusters.
- Demonstrated background in query optimization, database migrations, and microservices.
- Excellent communication, code review discipline, and mentorship of junior engineers.
- Familiarity with monitoring tools like Prometheus, Grafana, or Datadog is a big plus.`;

  function AtsOptimizerApp({ prefillResume = '', prefillTitle = '', savedResumes = [] }) {
    const [resumeText, setResumeText] = useState(prefillResume);
    const [resumeTitle, setResumeTitle] = useState(prefillTitle || 'My Resume');
    const [jdText, setJdText] = useState('');
    const [loading, setLoading] = useState(false);
    const [loadingStep, setLoadingStep] = useState(0);
    const [error, setError] = useState(null);
    const [results, setResults] = useState(null);
    const [copiedKey, setCopiedKey] = useState(null);

    const steps = [
      "Tokenizing technical vocabularies...",
      "Running deterministic n-gram keyword match...",
      "Calculating ATS match score & density...",
      "Synthesizing tailored summary & bullet rewrites..."
    ];

    useEffect(() => {
      let timer;
      if (loading) {
        timer = setInterval(() => {
          setLoadingStep(prev => (prev < steps.length - 1 ? prev + 1 : prev));
        }, 1500);
      } else {
        setLoadingStep(0);
      }
      return () => clearInterval(timer);
    }, [loading]);

    const loadSampleJd = () => {
      setJdText(SAMPLE_JD_TEXT);
      if (!resumeText) {
        if (typeof window.SAMPLE_RESUME_TEXT !== 'undefined') {
          setResumeText(window.SAMPLE_RESUME_TEXT);
          setResumeTitle('Alex Rivera - Full Stack');
        }
      }
    };

    const handleSelectSavedResume = (e) => {
      const selectedId = e.target.value;
      const item = savedResumes.find(r => String(r.id) === selectedId);
      if (item) {
        setResumeText(item.source_text);
        setResumeTitle(item.title);
      }
    };

    const handleFileUpload = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        setResumeText(event.target.result);
        setResumeTitle(f.name.replace(/\.[^/.]+$/, ""));
      };
      reader.readAsText(f);
    };

    const handleOptimize = async (e) => {
      if (e) e.preventDefault();
      setError(null);

      if (!resumeText.trim() || resumeText.trim().split(/\s+/).length < 20) {
        setError("Please input candidate resume text (at least 20 words).");
        return;
      }
      if (!jdText.trim() || jdText.trim().split(/\s+/).length < 20) {
        setError("Please paste the target job description (at least 20 words).");
        return;
      }

      setLoading(true);

      try {
        const formData = new FormData();
        formData.append('csrfmiddlewaretoken', window.CSRF_TOKEN || '');
        formData.append('resume_text', resumeText);
        formData.append('jd_text', jdText);

        const res = await fetch('/analyze/api/optimize/', {
          method: 'POST',
          headers: {
            'X-CSRFToken': window.CSRF_TOKEN || '',
          },
          body: formData
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Failed to run ATS optimizer.");
        }

        setResults(data.data);
        setLoading(false);

        setTimeout(() => {
          const el = document.getElementById('ats-results-container');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 100);

      } catch (err) {
        setLoading(false);
        setError(err.message || "An error occurred.");
        if (window.showToast) window.showToast(err.message, 'error');
      }
    };

    const copyText = (txt, key) => {
      navigator.clipboard.writeText(txt).then(() => {
        setCopiedKey(key);
        if (window.showToast) window.showToast("Copied to clipboard!", "success");
        setTimeout(() => setCopiedKey(null), 2500);
      });
    };

    return html`
      <div className="space-y-10">
        
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-200/90 dark:border-slate-800/90 shadow-xl space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-200/70 dark:border-slate-800/70">
            <div>
              <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                Target Job Description Matching
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Compare your resume against any job description to discover exact ATS skill gaps
              </p>
            </div>

            <button
              type="button"
              onClick=${loadSampleJd}
              className="self-start sm:self-auto text-xs font-semibold px-3 py-1.5 rounded-xl text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 hover:bg-indigo-100 transition-colors"
            >
              ⚡ Load Sample Tech JD & Resume
            </button>
          </div>

          ${error ? html`
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs sm:text-sm font-medium">
              ${error}
            </div>
          ` : null}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  1. Your Resume Text
                </label>

                ${savedResumes && savedResumes.length > 0 ? html`
                  <select
                    onChange=${handleSelectSavedResume}
                    className="text-xs bg-slate-100 dark:bg-slate-800 border-none rounded-lg px-2 py-1 text-slate-700 dark:text-slate-300 focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">Pick saved scan...</option>
                    ${savedResumes.map(r => html`
                      <option key=${r.id} value=${r.id}>${r.title} (${r.overall_score})</option>
                    `)}
                  </select>
                ` : null}
              </div>

              <textarea
                rows="12"
                value=${resumeText}
                onChange=${(e) => setResumeText(e.target.value)}
                placeholder="Paste your current resume content here (Summary, Experience, Skills, Education)..."
                className="w-full p-4 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
              ></textarea>

              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>${resumeText ? resumeText.trim().split(/\s+/).length : 0} words</span>
                <label className="cursor-pointer text-indigo-600 dark:text-indigo-400 hover:underline">
                  Upload .txt file
                  <input type="file" accept=".txt" onChange=${handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  2. Target Job Description
                </label>
                <button
                  type="button"
                  onClick=${() => setJdText(SAMPLE_JD_TEXT)}
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Insert sample JD
                </button>
              </div>

              <textarea
                rows="12"
                value=${jdText}
                onChange=${(e) => setJdText(e.target.value)}
                placeholder="Paste the target job description (Requirements, Responsibilities, Preferred Qualifications)..."
                className="w-full p-4 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
              ></textarea>

              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>${jdText ? jdText.trim().split(/\s+/).length : 0} words</span>
                <span>Workday, Greenhouse & Lever calibrated</span>
              </div>
            </div>

          </div>

          <div className="pt-4 border-t border-slate-200/70 dark:border-slate-800/70 flex justify-end">
            <button
              type="button"
              disabled=${loading}
              onClick=${handleOptimize}
              className=${`w-full sm:w-auto px-8 py-3.5 rounded-2xl text-sm font-bold text-white shadow-lg flex items-center justify-center gap-2 transition-all ${
                loading
                  ? 'bg-slate-400 dark:bg-slate-800 cursor-not-allowed'
                  : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-violet-500/25 active:scale-95'
              }`}
            >
              ${loading ? html`
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>${steps[loadingStep]}</span>
              ` : html`
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                <span>Run ATS Match Analysis</span>
              `}
            </button>
          </div>

        </div>

        ${results ? html`
          <div id="ats-results-container" className="space-y-8">
            
            <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-200/90 dark:border-slate-800/90 shadow-2xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                
                <div className="lg:col-span-4 flex flex-col items-center justify-center p-3 border-b lg:border-b-0 lg:border-r border-slate-200/70 dark:border-slate-800/70">
                  <div className="relative w-40 h-40 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="42" className="score-circle-track" strokeWidth="8" fill="transparent" />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        className=${`transition-all duration-1000 ease-out ${
                          results.match_score >= 80 ? 'stroke-emerald-500' : results.match_score >= 60 ? 'stroke-amber-500' : 'stroke-rose-500'
                        }`}
                        strokeWidth="8"
                        strokeDasharray="264"
                        strokeDashoffset=${264 - (264 * results.match_score) / 100}
                        strokeLinecap="round"
                        fill="transparent"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display font-black text-4xl text-slate-900 dark:text-white">
                        ${results.match_score}%
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest mt-0.5">
                        ATS Match
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 text-center">
                    <span className=${`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                      results.match_score >= 80
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/60'
                        : results.match_score >= 60
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/60'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/60'
                    }`}>
                      ${results.match_score >= 80 ? 'High ATS Compatibility' : results.match_score >= 60 ? 'Moderate Match - Add Skills' : 'High Rejection Risk'}
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-8 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Target Role:</span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60">
                      ${results.role_title}
                    </span>
                  </div>

                  <p className="font-display font-medium text-base sm:text-lg text-slate-900 dark:text-white leading-relaxed">
                    ${results.verdict}
                  </p>

                  ${results.formatting_warnings && results.formatting_warnings.length > 0 ? html`
                    <div className="pt-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                        ATS Formatting Health
                      </span>
                      <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                        ${results.formatting_warnings.map((w, i) => html`
                          <li key=${i} className="flex items-center gap-2">
                            <span className="text-amber-500 font-bold">&#9679;</span>
                            <span>${w}</span>
                          </li>
                        `)}
                      </ul>
                    </div>
                  ` : null}
                </div>

              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              <div className="glass-panel rounded-3xl p-6 sm:p-7 border border-emerald-200/70 dark:border-emerald-950/60 bg-emerald-50/15 dark:bg-emerald-950/10 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-emerald-200/50 dark:border-emerald-900/40">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-xs font-bold">
                      &#10003;
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      Matched Keywords (${results.matched_keywords ? results.matched_keywords.length : 0})
                    </h3>
                  </div>
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Verified in Resume</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  ${results.matched_keywords && results.matched_keywords.length > 0 ? (
                    results.matched_keywords.map((kw, i) => html`
                      <span
                        key=${i}
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-100/70 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200/60 dark:border-emerald-800/60"
                      >
                        <svg className="w-3 h-3 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
                        ${kw}
                      </span>
                    `)
                  ) : html`<p className="text-xs text-slate-500">No overlapping keywords detected.</p>`}
                </div>
              </div>

              <div className="glass-panel rounded-3xl p-6 sm:p-7 border border-rose-200/70 dark:border-rose-950/60 bg-rose-50/15 dark:bg-rose-950/10 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-rose-200/50 dark:border-rose-900/40">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-rose-100 dark:bg-rose-900 text-rose-700 dark:text-rose-300 flex items-center justify-center text-xs font-bold">
                      !
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      Missing Target Keywords
                    </h3>
                  </div>
                  <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">Add to pass ATS threshold</span>
                </div>

                <div className="space-y-3">
                  ${results.missing_hard_skills && results.missing_hard_skills.length > 0 ? html`
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block mb-1">
                        Hard Skills / Frameworks
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        ${results.missing_hard_skills.map((s, i) => html`
                          <span key=${i} className="text-xs font-medium px-2 py-0.5 rounded-md bg-rose-100/70 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200/50">
                            + ${s}
                          </span>
                        `)}
                      </div>
                    </div>
                  ` : null}

                  ${results.missing_tools && results.missing_tools.length > 0 ? html`
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block mb-1">
                        Cloud & Infrastructure
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        ${results.missing_tools.map((s, i) => html`
                          <span key=${i} className="text-xs font-medium px-2 py-0.5 rounded-md bg-amber-100/70 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200/50">
                            + ${s}
                          </span>
                        `)}
                      </div>
                    </div>
                  ` : null}

                  ${results.missing_soft_skills && results.missing_soft_skills.length > 0 ? html`
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 block mb-1">
                        Leadership & Collaboration
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        ${results.missing_soft_skills.map((s, i) => html`
                          <span key=${i} className="text-xs font-medium px-2 py-0.5 rounded-md bg-violet-100/70 dark:bg-violet-950/60 text-violet-800 dark:text-violet-200 border border-violet-200/50">
                            + ${s}
                          </span>
                        `)}
                      </div>
                    </div>
                  ` : null}
                </div>
              </div>

            </div>

            ${results.tailored_summary ? html`
              <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-200/90 dark:border-slate-800/90 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                      Tailored Professional Summary
                    </h3>
                    <p className="text-xs text-slate-500">
                      Engineered to match the tone and keyword weights of this specific job posting.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick=${() => copyText(results.tailored_summary, 'summary')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 hover:bg-indigo-100 transition-all"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" /></svg>
                    ${copiedKey === 'summary' ? 'Copied!' : 'Copy Summary'}
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800/80">
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                    ${results.tailored_summary}
                  </p>
                </div>
              </div>
            ` : null}

            ${results.tailored_bullets && results.tailored_bullets.length > 0 ? html`
              <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-200/90 dark:border-slate-800/90 space-y-6">
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                    Target-Aligned Bullet Rewrites
                  </h3>
                  <p className="text-xs text-slate-500">
                    Bullets from your resume re-engineered to explicitly demonstrate target job qualifications.
                  </p>
                </div>

                <div className="space-y-5">
                  ${results.tailored_bullets.map((b, i) => html`
                    <div key=${i} className="p-5 rounded-2xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 space-y-3">
                      
                      <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-bold uppercase tracking-wider text-[10px] text-slate-500 block mb-0.5">Original</span>
                        &ldquo;${b.original}&rdquo;
                      </div>

                      <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" /></svg>
                            Job-Aligned Rewrite
                          </span>
                          <button
                            type="button"
                            onClick=${() => copyText(b.rewritten, `bullet-${i}`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-900/50 hover:bg-emerald-200 transition-all"
                          >
                            ${copiedKey === `bullet-${i}` ? 'Copied!' : 'Copy Bullet'}
                          </button>
                        </div>

                        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                          ${b.rewritten}
                        </p>

                        ${b.alignment_reason ? html`
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-emerald-200/40 dark:border-emerald-900/30">
                            <strong>JD Alignment:</strong> ${b.alignment_reason}
                          </p>
                        ` : null}
                      </div>

                    </div>
                  `)}
                </div>
              </div>
            ` : null}

          </div>
        ` : null}

      </div>
    `;
  }

  function mountOptimizer() {
    const rootEl = document.getElementById('ats-optimizer-root');
    if (rootEl && html) {
      const prefillResume = rootEl.getAttribute('data-prefill-resume') || '';
      const prefillTitle = rootEl.getAttribute('data-prefill-title') || '';
      let savedResumes = [];
      try {
        savedResumes = JSON.parse(rootEl.getAttribute('data-saved-resumes') || '[]');
      } catch(e){}

      ReactDOM.createRoot(rootEl).render(
        html`<${AtsOptimizerApp}
          prefillResume=${prefillResume}
          prefillTitle=${prefillTitle}
          savedResumes=${savedResumes}
        />`
      );
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountOptimizer);
  } else {
    mountOptimizer();
  }
})();
