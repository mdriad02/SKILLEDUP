(() => {
  const body = document.body;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Header shadow once the page scrolls
  const hdr = $('#hdr');
  const onScroll = () => hdr && hdr.classList.toggle('scrolled', window.scrollY > 10);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Hero background video ----------
  const video = $('#heroVideo');
  const pauseBtn = $('#heroPause');
  if (video) {
    const setPaused = (paused) => {
      if (paused) video.pause(); else video.play().catch(() => {});
      if (pauseBtn) {
        pauseBtn.setAttribute('aria-pressed', paused);
        pauseBtn.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
      }
    };
    // Respect reduced-motion preferences: show the still poster instead of playing
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
    if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!video.paused));
  }

  // ---------- Mobile drawer ----------
  const burger = $('#burger');
  const drawer = $('#drawer');
  const setDrawer = (open) => {
    body.classList.toggle('menu-open', open);
    if (burger) burger.setAttribute('aria-expanded', open);
    if (drawer) drawer.setAttribute('aria-hidden', !open);
    if (open) requestAnimationFrame(() => { const c = $('#drawerClose'); if (c) c.focus(); });
    else if (burger && drawer && drawer.contains(document.activeElement)) burger.focus();
  };
  if (burger && drawer) {
    burger.addEventListener('click', () => setDrawer(!body.classList.contains('menu-open')));
    $$('[data-close-drawer]', drawer).forEach((el) => el.addEventListener('click', () => setDrawer(false)));
    drawer.addEventListener('click', (e) => { if (e.target.closest('a')) setDrawer(false); });
    window.matchMedia('(min-width: 961px)').addEventListener('change', (m) => { if (m.matches) setDrawer(false); });
  }

  // ---------- Desktop dropdowns (hover via CSS; click/tap + keyboard here) ----------
  const closeAll = (except) => $$('.dd.open').forEach((d) => {
    if (d === except) return;
    d.classList.remove('open');
    d.querySelector('.dd-btn').setAttribute('aria-expanded', 'false');
  });
  $$('.dd-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const dd = btn.parentElement;
      const open = !dd.classList.contains('open');
      closeAll(dd);
      dd.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open);
    });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.dd')) closeAll(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeAll();
    if (body.classList.contains('menu-open')) setDrawer(false);
  });

  // ---------- Scroll reveal ----------
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach((el) => io.observe(el));
    // Safety net: never leave on-screen content hidden if the observer is slow to fire
    setTimeout(() => reveals.forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); }), 1200);
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  // ---------- Tabs that filter a card grid by audience ----------
  $$('[data-tabs]').forEach((tabs) => {
    const grid = $(tabs.dataset.tabs);
    if (!grid) return;
    tabs.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-filter]');
      if (!b) return;
      $$('button', tabs).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      $$('.ccard', grid).forEach((card) => {
        card.hidden = b.dataset.filter !== 'all' && card.dataset.audience !== b.dataset.filter;
        card.classList.add('in');
      });
    });
  });

  // ---------- Units of competency: type filter + search ----------
  const units = $('.units');
  if (units) {
    let type = 'all';
    let q = '';
    const empty = $('.units-empty');
    const apply = () => {
      let shown = 0;
      $$('li', units).forEach((li) => {
        const ok = (type === 'all' || li.dataset.type === type) && (!q || li.textContent.toLowerCase().includes(q));
        li.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    };
    $$('[data-unit-filter]').forEach((b) => b.addEventListener('click', () => {
      type = b.dataset.unitFilter;
      $$('[data-unit-filter]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      apply();
    }));
    const search = $('#unitSearch');
    if (search) search.addEventListener('input', () => { q = search.value.trim().toLowerCase(); apply(); });
  }

  // ---------- Document search on Student Info ----------
  const docSearch = $('#docSearch');
  if (docSearch) {
    docSearch.addEventListener('input', () => {
      const q = docSearch.value.trim().toLowerCase();
      $$('.doc-group').forEach((g) => {
        let shown = 0;
        $$('.doc', g).forEach((d) => { const ok = !q || d.textContent.toLowerCase().includes(q); d.hidden = !ok; if (ok) shown++; });
        g.hidden = shown === 0;
      });
    });
  }

  // ---------- Highlight the course section in view ----------
  const tocLinks = $$('.toc a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) tocLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    tocLinks.forEach((a) => { const s = $(a.getAttribute('href')); if (s) io.observe(s); });
  }
})();
