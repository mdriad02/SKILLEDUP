(() => {
  // Mobile sidebar
  const toggle = document.getElementById('sideToggle');
  if (toggle) toggle.addEventListener('click', () => document.body.classList.toggle('side-open'));

  // Confirm before destructive actions (forms or individual buttons)
  document.addEventListener('submit', (e) => {
    const btn = e.submitter;
    const msg = (btn && btn.dataset.confirm) || e.target.dataset.confirm;
    if (msg && !confirm(msg)) { e.preventDefault(); return; }
    e.target.dataset.submitting = '1';
  });

  // Rich text editors (Quill) mirror into hidden inputs
  if (window.Quill) {
    document.querySelectorAll('.rte').forEach((el) => {
      const input = el.closest('form').querySelector(`input[name="${el.dataset.target}"]`);
      const q = new Quill(el, {
        theme: 'snow',
        modules: {
          toolbar: [
            [{ header: [2, 3, false] }],
            ['bold', 'italic', 'underline', 'link'],
            [{ list: 'ordered' }, { list: 'bullet' }],
            ['blockquote', 'image'],
            ['clean'],
          ],
        },
      });
      // Images are inserted by URL (from the Media library) rather than embedded as base64
      q.getModule('toolbar').addHandler('image', () => {
        const url = prompt('Image URL (upload in Media library, then paste the copied URL):');
        if (url) q.insertEmbed((q.getSelection(true) || { index: 0 }).index, 'image', url, 'user');
      });
      q.on('text-change', () => {
        input.value = q.root.innerHTML === '<p><br></p>' ? '' : q.root.innerHTML;
        markDirty(el.closest('form'));
      });
    });
  }

  // Warn about unsaved changes
  const dirty = new WeakSet();
  function markDirty(form) { if (form && form.hasAttribute('data-dirty-guard')) dirty.add(form); }
  document.querySelectorAll('form[data-dirty-guard]').forEach((f) => {
    f.addEventListener('input', () => markDirty(f));
    f.addEventListener('change', () => markDirty(f));
  });
  window.addEventListener('beforeunload', (e) => {
    const pending = [...document.querySelectorAll('form[data-dirty-guard]')].some((f) => dirty.has(f) && !f.dataset.submitting);
    if (pending) { e.preventDefault(); e.returnValue = ''; }
  });

  // Live filter for lists
  document.querySelectorAll('[data-filter]').forEach((input) => {
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      document.querySelectorAll(input.dataset.filter).forEach((row) => {
        row.style.display = !q || row.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    });
  });

  // Repeatable rows (campuses, contacts) and removable table rows
  document.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-remove-row]');
    if (rm) {
      const row = rm.closest('.repeat-row, tr');
      const form = rm.closest('form');
      row.remove();
      markDirty(form);
      return;
    }
    const add = e.target.closest('[data-add-row]');
    if (add) {
      const wrap = add.previousElementSibling;
      const tpl = wrap.querySelector('.repeat-row');
      if (!tpl) return;
      const clone = tpl.cloneNode(true);
      clone.querySelectorAll('input').forEach((i) => { i.value = ''; });
      wrap.appendChild(clone);
      clone.querySelector('input').focus();
    }
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      const url = location.origin + copy.dataset.copy;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(
        () => { const t = copy.innerHTML; copy.textContent = 'Copied!'; setTimeout(() => { copy.innerHTML = t; }, 1400); },
        () => prompt('Copy this URL:', url),
      );
    }
  });

  // Show which document rows have a pending replacement file
  document.querySelectorAll('.file-mini input').forEach((i) => i.addEventListener('change', () => i.parentElement.classList.toggle('has', !!i.files.length)));

  // Drag & drop uploads in Media library
  const dz = document.getElementById('dropzone');
  if (dz) {
    const input = dz.querySelector('input[type=file]');
    ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
    dz.addEventListener('drop', (e) => { input.files = e.dataTransfer.files; dz.submit(); });
  }

  // Auto-hide success toast
  const toast = document.querySelector('.toast');
  if (toast) {
    setTimeout(() => toast.remove(), 5000);
    const url = new URL(location.href);
    if (url.searchParams.has('msg')) { url.searchParams.delete('msg'); history.replaceState(null, '', url); }
  }
})();
