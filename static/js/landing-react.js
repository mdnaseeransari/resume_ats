// High-Performance Native React Landing Page Components (Zero Babel, Instant Load)
(function() {
  const { useState, useEffect } = React;
  const html = window.html || (window.htm ? window.htm.bind(React.createElement) : null);

  function HeroScorePreview() {
    const [score, setScore] = useState(0);
    const [activeTab, setActiveTab] = useState('impact');
    const targetScore = 88;

    useEffect(() => {
      let start = 0;
      const duration = 1000;
      const stepTime = 20;
      const steps = duration / stepTime;
      const increment = targetScore / steps;

      const timer = setInterval(() => {
        start += increment;
        if (start >= targetScore) {
          setScore(targetScore);
          clearInterval(timer);
        } else {
          setScore(Math.floor(start));
        }
      }, stepTime);

      return () => clearInterval(timer);
    }, []);

    const tabData = {
      impact: {
        label: 'Impact Score',
        score: '92/100',
        badge: 'Exceptional',
        badgeColor: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        desc: 'All core bullets employ Google XYZ formula (Accomplished X, measured by Y, by doing Z).',
        sampleBefore: 'Built API endpoints for the company customer dashboard.',
        sampleAfter: 'Engineered 14 RESTful APIs with Redis caching, scaling throughput by 240% across 500k MAUs.'
      },
      keywords: {
        label: 'ATS Match',
        score: '85/100',
        badge: 'High Match',
        badgeColor: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
        desc: '18 of 21 target skills found in context. Recommended addition: Distributed Systems, Docker.',
        sampleBefore: 'Managed database migrations and cloud infrastructure.',
        sampleAfter: 'Orchestrated PostgreSQL migrations & AWS ECS deployments with zero downtime across 4 regions.'
      },
      structure: {
        label: 'Structure & ATS',
        score: '96/100',
        badge: 'Perfect ATS',
        badgeColor: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        desc: 'Single column layout, standard headers, clean date formatting readable by all major ATS parsers.',
        sampleBefore: 'Skills: Python, Django, React, JS, Git, SQL, Postgres, HTML...',
        sampleAfter: 'Languages: Python, JavaScript, TypeScript | Frameworks: Django, React, Tailwind | Cloud: AWS, Docker'
      }
    };

    const current = tabData[activeTab];
    const circleOffset = 264 - (264 * score) / 100;

    return html`
      <div className="w-full glass-panel rounded-3xl p-6 sm:p-7 shadow-2xl shadow-indigo-500/10 border border-slate-200/90 dark:border-slate-800/90 text-left transition-all duration-300">
        
        <div className="flex items-center justify-between pb-5 border-b border-slate-200/70 dark:border-slate-800/70">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Live AI Analysis
            </span>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            Senior Full-Stack Engineer
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 py-6 items-center">
          
          <div className="sm:col-span-5 flex flex-col items-center justify-center p-3">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  className="score-circle-track"
                  strokeWidth="7"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  className="transition-all duration-1000 ease-out stroke-indigo-600 dark:stroke-indigo-400"
                  strokeWidth="7.5"
                  strokeDasharray="264"
                  strokeDashoffset=${circleOffset}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display font-extrabold text-3xl text-slate-900 dark:text-white">
                  ${score}
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Overall
                </span>
              </div>
            </div>
            <span className="mt-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 rounded-full border border-emerald-200/50 dark:border-emerald-800/50">
              Top 5% Candidate
            </span>
          </div>

          <div className="sm:col-span-7 space-y-3">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-600 dark:text-slate-300">Impact & Metrics</span>
                <span className="text-slate-900 dark:text-white font-semibold">92%</span>
              </div>
              <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all duration-1000" style=${{ width: `${Math.min(score, 92)}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-600 dark:text-slate-300">ATS Keyword Match</span>
                <span className="text-slate-900 dark:text-white font-semibold">85%</span>
              </div>
              <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-violet-500 to-purple-600 rounded-full transition-all duration-1000" style=${{ width: `${Math.min(score, 85)}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-600 dark:text-slate-300">Structure & Formatting</span>
                <span className="text-slate-900 dark:text-white font-semibold">96%</span>
              </div>
              <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full transition-all duration-1000" style=${{ width: `${Math.min(score, 96)}%` }}></div>
              </div>
            </div>
          </div>

        </div>

        <div className="pt-4 border-t border-slate-200/70 dark:border-slate-800/70">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 dark:bg-slate-800/60 rounded-xl mb-4">
            ${['impact', 'keywords', 'structure'].map((key) => html`
              <button
                key=${key}
                onClick=${() => setActiveTab(key)}
                className=${`flex-1 py-1.5 text-xs font-medium rounded-lg capitalize transition-all ${
                  activeTab === key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm font-semibold'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                ${key}
              </button>
            `)}
          </div>

          <div className="p-3.5 rounded-2xl bg-white/60 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                ${current.label}
              </span>
              <span className=${`text-[11px] px-2 py-0.5 rounded-full border font-medium ${current.badgeColor}`}>
                ${current.badge}
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              ${current.desc}
            </p>

            <div className="space-y-2 pt-1">
              <div className="p-2.5 rounded-lg bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/50">
                <span className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400 block mb-0.5">
                  Before (Generic)
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 line-through opacity-80">
                  ${current.sampleBefore}
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-900/50">
                <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mb-0.5">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path></svg>
                  ResumeIQ AI Rewrite (High Impact)
                </span>
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                  ${current.sampleAfter}
                </p>
              </div>
            </div>
          </div>

        </div>

      </div>
    `;
  }

  function FaqAccordion() {
    const [openIndex, setOpenIndex] = useState(0);

    const faqs = [
      {
        q: "How does ResumeIQ score my resume compared to real recruiters?",
        a: "ResumeIQ utilizes a multi-dimensional rubric calibrated against top Silicon Valley engineering bars. It grades six foundational vectors: Quantifiable Impact (XYZ formula), Keyword Alignment, Section Structure, Formatting/Parsability, Brevity, and Clarity. Every score includes granular bullet-by-bullet feedback."
      },
      {
        q: "What is an ATS and why does my resume fail its checks?",
        a: "Applicant Tracking Systems (such as Greenhouse, Lever, and Workday) parse resumes into structured databases. Multi-column tables, text boxes, and missing technical keywords cause parsers to misread or reject files. ResumeIQ identifies these friction points deterministically before you apply."
      },
      {
        q: "Can I tailor my resume for a specific job description?",
        a: "Yes! Our ATS Optimizer module lets you paste any job description alongside your resume. It executes tokenized keyword extraction to highlight matching vs missing technical skills, soft skills, and cloud tools, with one-click tailored AI rewrites."
      },
      {
        q: "Is my personal information stored or used for AI training?",
        a: "No. ResumeIQ prioritizes candidate privacy. Guest analyses are performed ephemerally. Uploaded resumes are never sold, never shared with third parties, and never used to train public machine learning models."
      },
      {
        q: "What templates are available in the Live Resume Builder?",
        a: "The builder includes 3 modern, ATS-certified templates (Classic, Modern, and Minimal) guaranteeing single-column semantic readability with live preview and direct PDF export."
      }
    ];

    return html`
      <div className="space-y-4 max-w-3xl mx-auto">
        ${faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return html`
            <div
              key=${idx}
              className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md overflow-hidden transition-all duration-200"
            >
              <button
                type="button"
                onClick=${() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <span className="font-display font-semibold text-base sm:text-lg text-slate-900 dark:text-white">
                  ${faq.q}
                </span>
                <span className=${`ml-4 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition-transform duration-200 ${isOpen ? 'rotate-180 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400' : ''}`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M19 9l-7 7-7-7" />
                  </svg>
                </span>
              </button>
              ${isOpen ? html`
                <div className="px-6 pb-6 pt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/60">
                  ${faq.a}
                </div>
              ` : null}
            </div>
          `;
        })}
      </div>
    `;
  }

  function mountLanding() {
    const heroRoot = document.getElementById('hero-score-preview-root');
    if (heroRoot && html) {
      ReactDOM.createRoot(heroRoot).render(html`<${HeroScorePreview} />`);
    }

    const faqRoot = document.getElementById('faq-accordion-root');
    if (faqRoot && html) {
      ReactDOM.createRoot(faqRoot).render(html`<${FaqAccordion} />`);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountLanding);
  } else {
    mountLanding();
  }
})();
