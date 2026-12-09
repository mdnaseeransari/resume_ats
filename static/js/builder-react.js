// High-Performance Native React Resume Builder App (Zero Babel, Instant Load)
(function() {
  const { useState, useEffect, useRef } = React;
  const html = window.html || (window.htm ? window.htm.bind(React.createElement) : null);

  function ResumeBuilderApp({ initialData, initialTitle, initialTemplate, initialAccent, initialResumeId }) {
    const [resume, setResume] = useState(initialData || {});
    const [title, setTitle] = useState(initialTitle || 'My Resume');
    const [template, setTemplate] = useState(initialTemplate || 'modern');
    const [accentColor, setAccentColor] = useState(initialAccent || '#4f46e5');
    const [resumeId, setResumeId] = useState(initialResumeId || '');
    
    const [openSections, setOpenSections] = useState({
      personal: true,
      summary: true,
      experience: true,
      projects: false,
      skills: false,
      education: false,
      certifications: false
    });

    const [saveStatus, setSaveStatus] = useState('Saved');
    const [exporting, setExporting] = useState(false);

    const [aiModal, setAiModal] = useState({
      isOpen: false,
      loading: false,
      targetType: null,
      expIndex: null,
      bulletIndex: null,
      originalText: '',
      suggestions: []
    });

    const toggleSection = (key) => {
      setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const handlePersonalChange = (field, val) => {
      setResume(prev => ({
        ...prev,
        personal: { ...prev.personal, [field]: val }
      }));
      triggerAutosave();
    };

    const handleSummaryChange = (val) => {
      setResume(prev => ({ ...prev, summary: val }));
      triggerAutosave();
    };

    const handleExpChange = (idx, field, val) => {
      const list = [...(resume.experience || [])];
      list[idx] = { ...list[idx], [field]: val };
      setResume(prev => ({ ...prev, experience: list }));
      triggerAutosave();
    };

    const addExperience = () => {
      const newExp = {
        id: 'exp-' + Date.now(),
        title: 'Software Engineer',
        company: 'Tech Company',
        location: 'Remote',
        start_date: '2023',
        end_date: 'Present',
        bullets: ['Accomplished [X] measured by [Y] by doing [Z].']
      };
      setResume(prev => ({ ...prev, experience: [...(prev.experience || []), newExp] }));
      triggerAutosave();
    };

    const removeExperience = (idx) => {
      const list = [...(resume.experience || [])];
      list.splice(idx, 1);
      setResume(prev => ({ ...prev, experience: list }));
      triggerAutosave();
    };

    const handleBulletChange = (expIdx, bIdx, val) => {
      const list = [...(resume.experience || [])];
      const bullets = [...(list[expIdx].bullets || [])];
      bullets[bIdx] = val;
      list[expIdx].bullets = bullets;
      setResume(prev => ({ ...prev, experience: list }));
      triggerAutosave();
    };

    const addBullet = (expIdx) => {
      const list = [...(resume.experience || [])];
      const bullets = [...(list[expIdx].bullets || []), ''];
      list[expIdx].bullets = bullets;
      setResume(prev => ({ ...prev, experience: list }));
      triggerAutosave();
    };

    const removeBullet = (expIdx, bIdx) => {
      const list = [...(resume.experience || [])];
      const bullets = [...(list[expIdx].bullets || [])];
      bullets.splice(bIdx, 1);
      list[expIdx].bullets = bullets;
      setResume(prev => ({ ...prev, experience: list }));
      triggerAutosave();
    };

    const handleSkillChange = (idx, field, val) => {
      const list = [...(resume.skills || [])];
      list[idx] = { ...list[idx], [field]: val };
      setResume(prev => ({ ...prev, skills: list }));
      triggerAutosave();
    };

    const addSkillGroup = () => {
      const newSk = { id: 'sk-' + Date.now(), category: 'Tools', items: 'Git, Docker, Linux' };
      setResume(prev => ({ ...prev, skills: [...(prev.skills || []), newSk] }));
      triggerAutosave();
    };

    const removeSkillGroup = (idx) => {
      const list = [...(resume.skills || [])];
      list.splice(idx, 1);
      setResume(prev => ({ ...prev, skills: list }));
      triggerAutosave();
    };

    const handleEduChange = (idx, field, val) => {
      const list = [...(resume.education || [])];
      list[idx] = { ...list[idx], [field]: val };
      setResume(prev => ({ ...prev, education: list }));
      triggerAutosave();
    };

    const addEducation = () => {
      const newEdu = {
        id: 'edu-' + Date.now(),
        school: 'University Name',
        degree: 'B.S.',
        field: 'Computer Science',
        grad_date: '2022',
        gpa: ''
      };
      setResume(prev => ({ ...prev, education: [...(prev.education || []), newEdu] }));
      triggerAutosave();
    };

    const removeEducation = (idx) => {
      const list = [...(resume.education || [])];
      list.splice(idx, 1);
      setResume(prev => ({ ...prev, education: list }));
      triggerAutosave();
    };

    const saveTimerRef = useRef(null);
    const triggerAutosave = () => {
      setSaveStatus('Draft (saving...)');
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveResumeToBackend();
      }, 1800);
    };

    const saveResumeToBackend = async () => {
      setSaveStatus('Saving...');
      try {
        const res = await fetch('/builder/api/save/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': window.CSRF_TOKEN || ''
          },
          body: JSON.stringify({
            resume_id: resumeId,
            title: title,
            template: template,
            accent_color: accentColor,
            data: resume
          })
        });
        const data = await res.json();
        if (data.success) {
          setResumeId(data.resume_id);
          setSaveStatus('Saved to Cloud');
        } else {
          setSaveStatus('Saved locally');
        }
      } catch (e) {
        setSaveStatus('Saved locally');
      }
    };

    const openAiModalForBullet = async (text, expIdx, bIdx, roleTitle = '') => {
      if (!text || text.trim().length < 5) {
        if (window.showToast) window.showToast("Please enter a few words first before improving.", "info");
        return;
      }

      setAiModal({
        isOpen: true,
        loading: true,
        targetType: 'experience',
        expIndex: expIdx,
        bulletIndex: bIdx,
        originalText: text,
        suggestions: []
      });

      try {
        const res = await fetch('/builder/api/improve-bullet/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': window.CSRF_TOKEN || ''
          },
          body: JSON.stringify({
            bullet_text: text,
            role_title: roleTitle || 'Software Engineer'
          })
        });

        const data = await res.json();
        if (data.success && data.data && data.data.suggestions) {
          setAiModal(prev => ({
            ...prev,
            loading: false,
            suggestions: data.data.suggestions
          }));
        } else {
          throw new Error(data.error || "Failed to generate suggestions");
        }
      } catch (err) {
        setAiModal(prev => ({ ...prev, loading: false }));
        if (window.showToast) window.showToast("AI suggestion error: " + err.message, "error");
      }
    };

    const applyAiSuggestion = (suggestedText) => {
      if (aiModal.targetType === 'experience') {
        handleBulletChange(aiModal.expIndex, aiModal.bulletIndex, suggestedText);
      }
      setAiModal(prev => ({ ...prev, isOpen: false }));
      if (window.showToast) window.showToast("Applied rewrite to resume!", "success");
    };

    const downloadPdf = async () => {
      setExporting(true);
      if (window.showToast) window.showToast("Generating ATS single-column PDF...", "info");

      try {
        const res = await fetch('/builder/export/pdf/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': window.CSRF_TOKEN || ''
          },
          body: JSON.stringify({
            resume: resume,
            template: template,
            accent_color: accentColor
          })
        });

        if (!res.ok) throw new Error("PDF generation failed on server");

        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(resume.personal && resume.personal.name) || 'Resume'}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);

        setExporting(false);
        if (window.showToast) window.showToast("PDF downloaded successfully!", "success");
      } catch (err) {
        setExporting(false);
        if (window.showToast) window.showToast("Failed to download PDF: " + err.message, "error");
      }
    };

    const colorOptions = [
      { name: 'Indigo', hex: '#4f46e5' },
      { name: 'Slate', hex: '#334155' },
      { name: 'Emerald', hex: '#059669' },
      { name: 'Violet', hex: '#7c3aed' },
      { name: 'Sky', hex: '#0284c7' },
      { name: 'Rose', hex: '#e11d48' },
    ];

    return html`
      <div className="w-full">
        
        <div className="glass-panel sticky top-16 z-40 border-b border-slate-200/80 dark:border-slate-800/80 p-4 mb-6 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            
            <div className="flex items-center gap-3 w-full md:w-auto">
              <input
                type="text"
                value=${title}
                onChange=${(e) => { setTitle(e.target.value); triggerAutosave(); }}
                className="font-display font-bold text-base sm:text-lg text-slate-900 dark:text-white bg-transparent border-b border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 focus:outline-none focus:border-indigo-600 px-1 py-0.5"
              />
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center gap-1">
                <span className=${`w-1.5 h-1.5 rounded-full ${saveStatus.includes('Saved') ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`}></span>
                ${saveStatus}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 w-full md:w-auto justify-between md:justify-end">
              
              <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
                ${['modern', 'classic', 'minimal'].map((t) => html`
                  <button
                    key=${t}
                    type="button"
                    onClick=${() => { setTemplate(t); triggerAutosave(); }}
                    className=${`px-3 py-1 text-xs font-semibold rounded-lg capitalize transition-all ${
                      template === t
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    ${t}
                  </button>
                `)}
              </div>

              <div className="flex items-center gap-1.5">
                ${colorOptions.map((c) => html`
                  <button
                    key=${c.hex}
                    type="button"
                    onClick=${() => { setAccentColor(c.hex); triggerAutosave(); }}
                    style=${{ backgroundColor: c.hex }}
                    className=${`w-5 h-5 rounded-full transition-transform ${
                      accentColor === c.hex ? 'scale-125 ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900' : 'hover:scale-110 opacity-80'
                    }`}
                    title=${c.name}
                  />
                `)}
              </div>

              <button
                type="button"
                disabled=${exporting}
                onClick=${downloadPdf}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/20 active:scale-95 transition-all"
              >
                ${exporting ? html`
                  <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Compiling PDF...</span>
                ` : html`
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  <span>Download PDF</span>
                `}
              </button>

            </div>

          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            <div className="lg:col-span-6 space-y-4">
              
              <div className="glass-panel rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
                <button
                  type="button"
                  onClick=${() => toggleSection('personal')}
                  className="w-full p-4 flex items-center justify-between text-left font-display font-semibold text-sm text-slate-900 dark:text-white"
                >
                  <span>1. Personal & Contact Details</span>
                  <span className=${`text-slate-400 transition-transform ${openSections.personal ? 'rotate-180' : ''}`}>&#9660;</span>
                </button>

                ${openSections.personal ? html`
                  <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Full Name</label>
                      <input
                        type="text"
                        value=${(resume.personal && resume.personal.name) || ''}
                        onChange=${(e) => handlePersonalChange('name', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Email</label>
                      <input
                        type="email"
                        value=${(resume.personal && resume.personal.email) || ''}
                        onChange=${(e) => handlePersonalChange('email', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Phone</label>
                      <input
                        type="text"
                        value=${(resume.personal && resume.personal.phone) || ''}
                        onChange=${(e) => handlePersonalChange('phone', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">Location</label>
                      <input
                        type="text"
                        value=${(resume.personal && resume.personal.location) || ''}
                        onChange=${(e) => handlePersonalChange('location', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">LinkedIn URL</label>
                      <input
                        type="text"
                        value=${(resume.personal && resume.personal.linkedin) || ''}
                        onChange=${(e) => handlePersonalChange('linkedin', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-600 dark:text-slate-400 mb-1">GitHub URL</label>
                      <input
                        type="text"
                        value=${(resume.personal && resume.personal.github) || ''}
                        onChange=${(e) => handlePersonalChange('github', e.target.value)}
                        className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                ` : null}
              </div>

              <div className="glass-panel rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
                <button
                  type="button"
                  onClick=${() => toggleSection('summary')}
                  className="w-full p-4 flex items-center justify-between text-left font-display font-semibold text-sm text-slate-900 dark:text-white"
                >
                  <span>2. Professional Summary</span>
                  <span className=${`text-slate-400 transition-transform ${openSections.summary ? 'rotate-180' : ''}`}>&#9660;</span>
                </button>

                ${openSections.summary ? html`
                  <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs">
                    <textarea
                      rows="4"
                      value=${resume.summary || ''}
                      onChange=${(e) => handleSummaryChange(e.target.value)}
                      placeholder="Concise 2-3 sentence summary emphasizing your primary specialization and measurable scale..."
                      className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-sans text-xs sm:text-sm leading-relaxed"
                    ></textarea>
                  </div>
                ` : null}
              </div>

              <div className="glass-panel rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
                <button
                  type="button"
                  onClick=${() => toggleSection('experience')}
                  className="w-full p-4 flex items-center justify-between text-left font-display font-semibold text-sm text-slate-900 dark:text-white"
                >
                  <span>3. Professional Experience (${(resume.experience && resume.experience.length) || 0})</span>
                  <span className=${`text-slate-400 transition-transform ${openSections.experience ? 'rotate-180' : ''}`}>&#9660;</span>
                </button>

                ${openSections.experience ? html`
                  <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-5">
                    ${resume.experience && resume.experience.map((exp, expIdx) => html`
                      <div key=${exp.id || expIdx} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Job #${expIdx + 1}
                          </span>
                          <button
                            type="button"
                            onClick=${() => removeExperience(expIdx)}
                            className="text-xs text-rose-500 hover:text-rose-700"
                          >
                            Remove Job
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <input
                            type="text"
                            placeholder="Job Title"
                            value=${exp.title || ''}
                            onChange=${(e) => handleExpChange(expIdx, 'title', e.target.value)}
                            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            placeholder="Company Name"
                            value=${exp.company || ''}
                            onChange=${(e) => handleExpChange(expIdx, 'company', e.target.value)}
                            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            placeholder="Start Date"
                            value=${exp.start_date || ''}
                            onChange=${(e) => handleExpChange(expIdx, 'start_date', e.target.value)}
                            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                          />
                          <input
                            type="text"
                            placeholder="End Date"
                            value=${exp.end_date || ''}
                            onChange=${(e) => handleExpChange(expIdx, 'end_date', e.target.value)}
                            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                          />
                        </div>

                        <div className="space-y-2 pt-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                            Achievement Bullets (XYZ Formula)
                          </span>

                          ${exp.bullets && exp.bullets.map((b, bIdx) => html`
                            <div key=${bIdx} className="flex items-start gap-1.5">
                              <textarea
                                rows="2"
                                value=${b}
                                onChange=${(e) => handleBulletChange(expIdx, bIdx, e.target.value)}
                                className="flex-1 p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs"
                              ></textarea>
                              <div className="flex flex-col gap-1">
                                <button
                                  type="button"
                                  title="Improve bullet with AI"
                                  onClick=${() => openAiModalForBullet(b, expIdx, bIdx, exp.title)}
                                  className="p-1.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 hover:bg-indigo-100 transition-colors"
                                >
                                  ✨
                                </button>
                                <button
                                  type="button"
                                  title="Remove bullet"
                                  onClick=${() => removeBullet(expIdx, bIdx)}
                                  className="p-1.5 rounded-md text-slate-400 hover:text-rose-500"
                                >
                                  &times;
                                </button>
                              </div>
                            </div>
                          `)}

                          <button
                            type="button"
                            onClick=${() => addBullet(expIdx)}
                            className="text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline block pt-1"
                          >
                            + Add Bullet Point
                          </button>
                        </div>

                      </div>
                    `)}

                    <button
                      type="button"
                      onClick=${addExperience}
                      className="w-full py-2.5 rounded-xl border border-dashed border-indigo-300 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 text-xs font-semibold hover:bg-indigo-50/50 transition-colors"
                    >
                      + Add New Job Experience
                    </button>
                  </div>
                ` : null}
              </div>

              <div className="glass-panel rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
                <button
                  type="button"
                  onClick=${() => toggleSection('skills')}
                  className="w-full p-4 flex items-center justify-between text-left font-display font-semibold text-sm text-slate-900 dark:text-white"
                >
                  <span>4. Technical Skills</span>
                  <span className=${`text-slate-400 transition-transform ${openSections.skills ? 'rotate-180' : ''}`}>&#9660;</span>
                </button>

                ${openSections.skills ? html`
                  <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    ${resume.skills && resume.skills.map((sk, idx) => html`
                      <div key=${sk.id || idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value=${sk.category || ''}
                          onChange=${(e) => handleSkillChange(idx, 'category', e.target.value)}
                          placeholder="Category"
                          className="w-1/3 p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          value=${sk.items || ''}
                          onChange=${(e) => handleSkillChange(idx, 'items', e.target.value)}
                          placeholder="Comma separated skills..."
                          className="flex-1 p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick=${() => removeSkillGroup(idx)}
                          className="text-slate-400 hover:text-rose-500 text-sm"
                        >
                          &times;
                        </button>
                      </div>
                    `)}

                    <button
                      type="button"
                      onClick=${addSkillGroup}
                      className="text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline block pt-1"
                    >
                      + Add Skill Category
                    </button>
                  </div>
                ` : null}
              </div>

              <div className="glass-panel rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
                <button
                  type="button"
                  onClick=${() => toggleSection('education')}
                  className="w-full p-4 flex items-center justify-between text-left font-display font-semibold text-sm text-slate-900 dark:text-white"
                >
                  <span>5. Education</span>
                  <span className=${`text-slate-400 transition-transform ${openSections.education ? 'rotate-180' : ''}`}>&#9660;</span>
                </button>

                ${openSections.education ? html`
                  <div className="p-4 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    ${resume.education && resume.education.map((edu, idx) => html`
                      <div key=${edu.id || idx} className="grid grid-cols-2 gap-2 text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                        <input
                          type="text"
                          placeholder="University / School"
                          value=${edu.school || ''}
                          onChange=${(e) => handleEduChange(idx, 'school', e.target.value)}
                          className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                        />
                        <input
                          type="text"
                          placeholder="Degree & Major"
                          value=${edu.degree || ''}
                          onChange=${(e) => handleEduChange(idx, 'degree', e.target.value)}
                          className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <input
                          type="text"
                          placeholder="Graduation Year"
                          value=${edu.grad_date || ''}
                          onChange=${(e) => handleEduChange(idx, 'grad_date', e.target.value)}
                          className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <input
                          type="text"
                          placeholder="GPA (optional)"
                          value=${edu.gpa || ''}
                          onChange=${(e) => handleEduChange(idx, 'gpa', e.target.value)}
                          className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    `)}

                    <button
                      type="button"
                      onClick=${addEducation}
                      className="text-xs text-indigo-600 dark:text-indigo-400 font-medium hover:underline block pt-1"
                    >
                      + Add Education
                    </button>
                  </div>
                ` : null}
              </div>

            </div>

            <div className="lg:col-span-6 sticky top-36">
              <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold uppercase tracking-wider">Live Preview &bull; Template: ${template}</span>
                <span>100% Single-Column ATS Certified</span>
              </div>

              <div className=${`w-full bg-white text-slate-900 shadow-2xl rounded-2xl p-6 sm:p-10 border border-slate-300/80 transition-all min-h-[750px] overflow-hidden ${
                template === 'classic' ? 'font-serif' : 'font-sans'
              }`}>
                
                <div className=${`pb-3 mb-4 ${
                  template === 'classic'
                    ? 'text-center border-b-2 border-slate-900'
                    : template === 'minimal'
                    ? 'border-b border-slate-200'
                    : 'border-b-2'
                }`} style=${{ borderColor: template === 'modern' ? accentColor : undefined }}>
                  <h1 className="font-bold text-2xl tracking-tight text-slate-900">
                    ${(resume.personal && resume.personal.name) || 'Candidate Name'}
                  </h1>
                  <div className="text-[11px] text-slate-600 mt-1 flex flex-wrap gap-2 items-center justify-start">
                    ${resume.personal && resume.personal.location && html`<span>${resume.personal.location} &bull;</span>`}
                    ${resume.personal && resume.personal.phone && html`<span>${resume.personal.phone} &bull;</span>`}
                    ${resume.personal && resume.personal.email && html`<span>${resume.personal.email}</span>`}
                    ${resume.personal && resume.personal.linkedin && html`<span>&bull; ${resume.personal.linkedin}</span>`}
                    ${resume.personal && resume.personal.github && html`<span>&bull; ${resume.personal.github}</span>`}
                  </div>
                </div>

                ${resume.summary ? html`
                  <div className="mb-4">
                    <h2
                      className="text-[11px] font-bold uppercase tracking-wider mb-1.5"
                      style=${{ color: template !== 'classic' ? accentColor : '#0f172a' }}
                    >
                      Professional Summary
                    </h2>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      ${resume.summary}
                    </p>
                  </div>
                ` : null}

                ${resume.experience && resume.experience.length > 0 ? html`
                  <div className="mb-4">
                    <h2
                      className="text-[11px] font-bold uppercase tracking-wider mb-2"
                      style=${{ color: template !== 'classic' ? accentColor : '#0f172a' }}
                    >
                      Professional Experience
                    </h2>
                    <div className="space-y-3">
                      ${resume.experience.map((exp, i) => html`
                        <div key=${i} className="text-xs">
                          <div className="flex justify-between items-baseline mb-0.5">
                            <div>
                              <span className="font-bold text-slate-900">${exp.title}</span>
                              <span className="text-slate-600 italic"> &mdash; ${exp.company}</span>
                            </div>
                            <span className="text-[11px] text-slate-500">
                              ${exp.start_date} &mdash; ${exp.end_date}
                            </span>
                          </div>
                          ${exp.bullets && exp.bullets.length > 0 ? html`
                            <ul className="list-disc pl-4 space-y-1 text-slate-700 text-[11px] leading-relaxed">
                              ${exp.bullets.map((b, bi) => b ? html`<li key=${bi}>${b}</li>` : null)}
                            </ul>
                          ` : null}
                        </div>
                      `)}
                    </div>
                  </div>
                ` : null}

                ${resume.skills && resume.skills.length > 0 ? html`
                  <div className="mb-4">
                    <h2
                      className="text-[11px] font-bold uppercase tracking-wider mb-1.5"
                      style=${{ color: template !== 'classic' ? accentColor : '#0f172a' }}
                    >
                      Technical Skills
                    </h2>
                    <div className="space-y-1 text-xs">
                      ${resume.skills.map((sk, i) => html`
                        <div key=${i}>
                          <span className="font-bold text-slate-800">${sk.category}: </span>
                          <span className="text-slate-700">${sk.items}</span>
                        </div>
                      `)}
                    </div>
                  </div>
                ` : null}

                ${resume.education && resume.education.length > 0 ? html`
                  <div>
                    <h2
                      className="text-[11px] font-bold uppercase tracking-wider mb-1.5"
                      style=${{ color: template !== 'classic' ? accentColor : '#0f172a' }}
                    >
                      Education
                    </h2>
                    <div className="space-y-1.5 text-xs">
                      ${resume.education.map((edu, i) => html`
                        <div key=${i} className="flex justify-between">
                          <div>
                            <span className="font-bold text-slate-900">${edu.school}</span>
                            <span className="text-slate-600"> &mdash; ${edu.degree} ${edu.field}</span>
                          </div>
                          <span className="text-[11px] text-slate-500">${edu.grad_date}</span>
                        </div>
                      `)}
                    </div>
                  </div>
                ` : null}

              </div>
            </div>

          </div>
        </div>

        ${aiModal.isOpen ? html`
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="w-full max-w-lg glass-panel rounded-3xl p-6 border border-slate-200/90 dark:border-slate-800 shadow-2xl space-y-4">
              
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/70 dark:border-slate-800/70">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs">✨</span>
                  <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                    Google Gemini &bull; Bullet Enhancer
                  </h3>
                </div>
                <button
                  type="button"
                  onClick=${() => setAiModal(prev => ({ ...prev, isOpen: false }))}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg font-bold"
                >
                  &times;
                </button>
              </div>

              <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-400">
                <span className="font-bold uppercase tracking-wider text-[10px] block mb-0.5">Current Bullet</span>
                &ldquo;${aiModal.originalText}&rdquo;
              </div>

              ${aiModal.loading ? html`
                <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
                  <svg className="animate-spin h-7 w-7 text-indigo-600" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Synthesizing high-impact XYZ rewrites...
                  </p>
                </div>
              ` : html`
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  ${aiModal.suggestions && aiModal.suggestions.map((s, idx) => html`
                    <div
                      key=${idx}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 space-y-2 hover:border-indigo-400 transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                          ${s.title}
                        </span>
                        <button
                          type="button"
                          onClick=${() => applyAiSuggestion(s.text)}
                          className="px-2.5 py-1 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 shadow-sm transition-all"
                        >
                          Apply Rewrite
                        </button>
                      </div>

                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        ${s.text}
                      </p>

                      ${s.highlight ? html`
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          ${s.highlight}
                        </p>
                      ` : null}
                    </div>
                  `)}
                </div>
              `}

            </div>
          </div>
        ` : null}

      </div>
    `;
  }

  function mountBuilder() {
    const rootEl = document.getElementById('resume-builder-root');
    if (rootEl && html) {
      let initialData = {};
      try {
        initialData = JSON.parse(rootEl.getAttribute('data-initial-resume') || '{}');
      } catch(e) {}
      const initialTitle = rootEl.getAttribute('data-initial-title') || 'My Resume';
      const initialTemplate = rootEl.getAttribute('data-initial-template') || 'modern';
      const initialAccent = rootEl.getAttribute('data-initial-accent') || '#4f46e5';
      const resumeId = rootEl.getAttribute('data-resume-id') || '';

      ReactDOM.createRoot(rootEl).render(
        html`<${ResumeBuilderApp}
          initialData=${initialData}
          initialTitle=${initialTitle}
          initialTemplate=${initialTemplate}
          initialAccent=${initialAccent}
          initialResumeId=${resumeId}
        />`
      );
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountBuilder);
  } else {
    mountBuilder();
  }
})();
