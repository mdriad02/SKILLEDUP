// Online application wizard: steps, conditional questions, draft autosave, direct document uploads.
(() => {
  const form = document.getElementById('applyForm');
  if (!form) return;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const DRAFT_KEY = 'su-apply-draft-v1';
  const steps = $$('.apply-step', form);
  const stepLinks = $$('[data-step-link]');
  const prev = $('#prevBtn'), next = $('#nextBtn'), submit = $('#submitBtn'), progress = $('#progressText');
  const alertBox = $('#formAlert');
  let current = 0;
  let maxReached = 0;

  // Choosing a course loads the questions for that course
  const courseSelect = $('#courseSelect');
  courseSelect.addEventListener('change', () => {
    if (courseSelect.value) location.href = '/apply?course=' + encodeURIComponent(courseSelect.value);
  });

  // ---------- conditional questions ----------
  const valueOf = (name) => {
    const els = $$(`[name="${CSS.escape(name)}"]`, form);
    if (!els.length) return '';
    const el = els[0];
    if (el.type === 'radio') return (els.find((e) => e.checked) || {}).value || '';
    if (el.type === 'checkbox') return els.length > 1 ? els.filter((e) => e.checked).map((e) => e.value) : (el.checked ? 'on' : '');
    return el.value;
  };
  function applyConditions() {
    $$('[data-show-field]', form).forEach((cell) => {
      const allowed = JSON.parse(cell.dataset.showIn);
      const v = valueOf(cell.dataset.showField);
      const show = allowed.includes(v === 'on' ? 'on' : String(v));
      cell.hidden = !show;
    });
  }
  form.addEventListener('change', applyConditions);
  applyConditions();

  // ---------- steps ----------
  function show(i) {
    current = Math.max(0, Math.min(i, steps.length - 1));
    maxReached = Math.max(maxReached, current);
    steps.forEach((s, k) => { s.hidden = k !== current; });
    stepLinks.forEach((l, k) => { l.classList.toggle('on', k === current); l.classList.toggle('done', k < maxReached && k !== current); });
    if (prev) prev.hidden = current === 0;
    const last = current === steps.length - 1;
    if (next) next.hidden = last;
    if (submit) submit.hidden = !last;
    if (progress) progress.textContent = `Step ${current + 1} of ${steps.length}`;
    if (alertBox) alertBox.hidden = true;
    const top = form.getBoundingClientRect().top + window.scrollY - 110;
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
  }
  stepLinks.forEach((l) => l.addEventListener('click', () => {
    const target = Number(l.dataset.stepLink);
    if (target <= maxReached) show(target);
  }));

  const setError = (name, msg) => {
    const el = $(`[data-err="${CSS.escape(name)}"]`, form);
    if (el) el.textContent = msg || '';
    const input = $(`[name="${CSS.escape(name)}"]`, form);
    if (input) input.closest('.field')?.classList.toggle('has-err', !!msg);
  };
  function validateStep(i) {
    let ok = true;
    let first = null;
    $$('[data-err]', steps[i]).forEach((e) => setError(e.dataset.err, ''));
    $$('.fcell', steps[i]).forEach((cell) => {
      if (cell.hidden) return;
      const req = cell.querySelector('em');
      const input = cell.querySelector('[name]');
      if (!input) return;
      const v = valueOf(input.name);
      let msg = '';
      if (req && (Array.isArray(v) ? !v.length : !v)) msg = 'Required';
      else if (input.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'Enter a valid email';
      if (msg) { ok = false; setError(input.name, msg); first = first || input; }
    });
    if (i === 0 && !courseSelect.value) { ok = false; setError('course', 'Please choose a course'); first = courseSelect; }
    if (first) first.focus({ preventScroll: false });
    return ok;
  }
  if (next) next.addEventListener('click', () => { if (validateStep(current)) { show(current + 1); saveDraft(); } });
  if (prev) prev.addEventListener('click', () => show(current - 1));

  // ---------- draft autosave (never ID numbers, signatures or files) ----------
  const sensitive = new Set($$('[data-sensitive]', form).map((e) => e.name).concat(['signatureName', 'token', 'website']));
  function saveDraft() {
    try {
      const data = {};
      new FormData(form).forEach((v, k) => {
        if (sensitive.has(k) || v instanceof File) return;
        (data[k] = data[k] || []).push(v);
      });
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ course: courseSelect.value, data, at: Date.now() }));
    } catch (e) { /* storage unavailable */ }
  }
  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (!d || d.course !== courseSelect.value || Date.now() - d.at > 14 * 864e5) return;
      Object.entries(d.data).forEach(([k, vals]) => {
        if (k === 'course') return;
        $$(`[name="${CSS.escape(k)}"]`, form).forEach((el) => {
          if (el.type === 'radio' || el.type === 'checkbox') el.checked = vals.includes(el.value) || (vals.includes('on') && el.value === 'on');
          else if (el.tagName !== 'INPUT' || el.type !== 'file') el.value = vals[0];
        });
      });
      applyConditions();
    } catch (e) { /* ignore */ }
  }
  loadDraft();
  let t;
  form.addEventListener('input', () => { clearTimeout(t); t = setTimeout(saveDraft, 600); });

  // ---------- documents ----------
  const chosen = {}; // key -> File[]
  $$('[data-doc-input]', form).forEach((input) => {
    input.addEventListener('change', () => {
      const key = input.dataset.docInput;
      chosen[key] = [...input.files];
      const label = input.closest('.doc-up').querySelector('[data-files]');
      label.textContent = chosen[key].length ? chosen[key].map((f) => `${f.name} (${(f.size / 1048576).toFixed(1)} MB)`).join(', ') : 'No file chosen';
      input.closest('.doc-up').classList.toggle('has-file', !!chosen[key].length);
    });
  });

  // ---------- signature pad ----------
  const pad = $('#sigPad');
  let drew = false;
  if (pad) {
    const ctx = pad.getContext('2d');
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.strokeStyle = '#14215a';
    let drawing = false;
    const pos = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
    pad.addEventListener('pointerdown', (e) => { drawing = true; drew = true; pad.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...pos(e)); });
    pad.addEventListener('pointermove', (e) => { if (!drawing) return; ctx.lineTo(...pos(e)); ctx.stroke(); });
    ['pointerup', 'pointercancel'].forEach((ev) => pad.addEventListener(ev, () => { drawing = false; }));
    $('#sigClear').addEventListener('click', () => { ctx.clearRect(0, 0, pad.width, pad.height); drew = false; });
  }

  // ---------- submit ----------
  async function uploadAll(token) {
    const items = Object.entries(chosen).flatMap(([key, files]) => files.map((file) => ({ key, file })));
    if (!items.length) return [];
    const r = await fetch('/apply/uploads', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, files: items.map(({ file }) => ({ name: file.name, type: file.type, size: file.size })) }),
    });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'Upload failed');
    const docs = [];
    for (let i = 0; i < items.length; i++) {
      const { key, file } = items[i];
      const slot = j.slots[i];
      progress.textContent = `Uploading ${i + 1} of ${items.length}…`;
      let body = file;
      if (slot.mode === 'supabase') { body = new FormData(); body.append('cacheControl', '3600'); body.append('', file); }
      const up = await fetch(slot.url, { method: slot.method, body, headers: slot.mode === 'local' ? { 'Content-Type': file.type || 'application/octet-stream' } : { 'x-upsert': 'false' } });
      if (!up.ok) throw new Error(`Could not upload ${file.name}`);
      const input = $(`[data-doc-input="${key}"]`, form);
      docs.push({ path: slot.path, category: key, label: input ? input.dataset.docLabel : key, name: file.name, size: file.size, type: file.type });
    }
    return docs;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateStep(current)) return;
    submit.disabled = true;
    const original = submit.innerHTML;
    submit.textContent = 'Submitting…';
    try {
      const token = form.dataset.token;
      const documents = await uploadAll(token);
      const payload = {};
      new FormData(form).forEach((v, k) => {
        if (v instanceof File) return;
        if (payload[k] === undefined) payload[k] = v;
        else payload[k] = [].concat(payload[k], v);
      });
      payload.documents = documents;
      if (pad && drew) payload.signatureImage = pad.toDataURL('image/png');
      progress.textContent = 'Submitting…';
      const r = await fetch('/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const j = await r.json().catch(() => ({}));
      if (j.ok) {
        try { localStorage.removeItem(DRAFT_KEY); } catch (x) { /* ignore */ }
        location.href = j.redirect;
        return;
      }
      if (j.errors) {
        Object.entries(j.errors).forEach(([k, msg]) => setError(k, msg));
        const firstErr = Object.keys(j.errors)[0];
        const el = $(`[name="${CSS.escape(firstErr)}"]`, form) || $(`[data-err="${CSS.escape(firstErr)}"]`, form);
        const step = el ? steps.indexOf(el.closest('.apply-step')) : -1;
        if (step >= 0) { show(step); el.focus && el.focus(); }
        throw new Error('Please check the highlighted answers.');
      }
      throw new Error(j.error || 'Something went wrong. Please try again.');
    } catch (err) {
      alertBox.textContent = err.message;
      alertBox.hidden = false;
      alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      progress.textContent = `Step ${current + 1} of ${steps.length}`;
    } finally {
      submit.disabled = false;
      submit.innerHTML = original;
    }
  });

  show(0);
})();
