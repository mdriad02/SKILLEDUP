(() => {
  const body = document.body;
  const nav = document.getElementById('nav');
  const burger = document.getElementById('burger');

  // Sticky nav shadow
  const onScroll = () => nav && nav.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu drawer
  const menu = document.getElementById('menu');
  const setMenu = (open) => {
    body.classList.toggle('menu-open', open);
    if (burger) burger.setAttribute('aria-expanded', open);
    // Focus after the drawer has become visible (hidden elements can't take focus)
    if (open) { const c = document.getElementById('menuClose'); if (c) requestAnimationFrame(() => c.focus()); } else if (burger && menu && menu.contains(document.activeElement)) burger.focus();
  };
  if (burger) {
    burger.addEventListener('click', (e) => { e.stopPropagation(); setMenu(!body.classList.contains('menu-open')); });
    const closeBtn = document.getElementById('menuClose');
    if (closeBtn) closeBtn.addEventListener('click', () => setMenu(false));
    // Tap outside the drawer (on the dimmed page) closes it
    document.addEventListener('click', (e) => {
      if (body.classList.contains('menu-open') && !e.target.closest('#menu') && !e.target.closest('#burger')) setMenu(false);
    });
    // Following a link inside the drawer closes it
    if (menu) menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    // Leaving phone width with the drawer open shouldn't leave the page locked
    window.matchMedia('(min-width: 961px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });
  }

  // Dropdowns: click toggles (needed for touch + mobile drawer)
  document.querySelectorAll('.dd-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const dd = btn.parentElement;
      const open = !dd.classList.contains('open');
      document.querySelectorAll('.dd.open').forEach((d) => { d.classList.remove('open'); d.firstElementChild.setAttribute('aria-expanded', 'false'); });
      dd.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.dd.open').forEach((d) => d.classList.remove('open'));
    if (body.classList.contains('menu-open')) setMenu(false);
  });

  // Unit filter on course pages
  document.querySelectorAll('[data-unit-filter]').forEach((b) => {
    b.addEventListener('click', () => {
      const t = b.dataset.unitFilter;
      document.querySelectorAll('[data-unit-filter]').forEach((x) => x.classList.toggle('on', x === b));
      document.querySelectorAll('.units li').forEach((li) => { li.hidden = t !== 'all' && li.dataset.type !== t; });
    });
  });

  // Highlight the course section currently in view
  const tocLinks = [...document.querySelectorAll('.toc a')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) tocLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    tocLinks.forEach((a) => { const s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
  }
})();
