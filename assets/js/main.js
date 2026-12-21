// Progressive enhancements: appearance switch, segmented controls, expandable rows,
// work filter, scroll-aware toolbar and navigation, and gentle reveal-on-scroll.
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Segmented controls: slide the thumb to the checked segment ----
  const syncSegmented = (seg) => {
    const inputs = [...seg.querySelectorAll('input[type="radio"]')];
    seg.style.setProperty('--n', String(inputs.length));
    seg.style.setProperty('--i', String(Math.max(0, inputs.findIndex((input) => input.checked))));
  };
  const segments = [...document.querySelectorAll('.segmented')];
  segments.forEach((seg) => seg.addEventListener('change', () => syncSegmented(seg)));

  // ---- Appearance: Automatic / Light / Dark ----
  const themeInputs = [...document.querySelectorAll('input[name="appearance"]')];
  const currentTheme = root.getAttribute('data-theme') || 'auto';
  let themeFade = null;
  themeInputs.forEach((input) => {
    input.checked = input.value === currentTheme;
    input.addEventListener('change', () => {
      const value = input.value;
      const apply = () => {
        if (value === 'light' || value === 'dark') root.setAttribute('data-theme', value);
        else root.removeAttribute('data-theme');
      };
      // Cross-fade the whole page in one step (Safari 18+, Chrome 111+); switch instantly elsewhere.
      if (themeFade) themeFade.skipTransition();
      themeFade = null;
      if (document.startViewTransition && !reduceMotion && document.visibilityState === 'visible') {
        themeFade = document.startViewTransition(apply);
      } else {
        apply();
      }
      try {
        if (value === 'auto') localStorage.removeItem('appearance');
        else localStorage.setItem('appearance', value);
      } catch (e) { /* storage unavailable */ }
    });
  });
  segments.forEach(syncSegmented);

  // ---- Expandable experience rows ----
  const setRowOpen = (item, open) => {
    const button = item.querySelector('button.row');
    if (!button) return;
    item.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
  };
  document.querySelectorAll('.row-item').forEach((item) => {
    const button = item.querySelector('button.row');
    if (!button) return;
    setRowOpen(item, item.hasAttribute('data-open'));
    button.addEventListener('click', () => setRowOpen(item, !item.classList.contains('open')));
  });

  // ---- Employer dock: open the matching role and highlight it ----
  const revealJob = (id) => {
    const item = document.getElementById(id);
    if (!item || !item.classList.contains('row-item')) return;
    setRowOpen(item, true);
    item.classList.remove('flash');
    void item.offsetWidth; // restart the highlight animation
    item.classList.add('flash');
    const button = item.querySelector('button.row');
    if (button) button.focus({ preventScroll: true });
  };
  document.querySelectorAll('.dock-item[href^="#job-"]').forEach((link) => {
    link.addEventListener('click', () => revealJob(link.getAttribute('href').slice(1)));
  });
  if (location.hash.startsWith('#job-')) revealJob(location.hash.slice(1));

  // ---- Selected work: filter by company ----
  const cards = [...document.querySelectorAll('.card[data-org]')];
  const status = document.getElementById('work-status');
  document.querySelectorAll('input[name="work-filter"]').forEach((input) => {
    input.addEventListener('change', () => {
      let shown = 0;
      cards.forEach((card) => {
        const show = input.value === 'all' || card.dataset.org === input.value;
        card.hidden = !show;
        if (show) {
          shown += 1;
          card.classList.add('in');
          if (!reduceMotion) {
            card.classList.remove('pop');
            void card.offsetWidth; // restart the animation
            card.classList.add('pop');
          }
        }
      });
      if (status) status.textContent = `${shown} ${shown === 1 ? 'project' : 'projects'} shown`;
    });
  });

  // ---- Toolbar: hairline once scrolled ----
  const toolbar = document.getElementById('toolbar');
  const onScroll = () => toolbar.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // ---- Scroll spy: sidebar, mobile pills and toolbar title ----
  const sections = [...document.querySelectorAll('main section[id]')];
  const navLinks = [...document.querySelectorAll('.side-link[href^="#"], .local-nav a[href^="#"]')];
  const toolbarTitle = document.getElementById('toolbar-title');
  const localNav = document.querySelector('.local-nav');

  const centerPill = (id) => {
    if (!localNav || localNav.offsetParent === null) return;
    const pill = localNav.querySelector(`a[href="#${id}"]`);
    if (!pill) return;
    const left = pill.offsetLeft - (localNav.clientWidth - pill.offsetWidth) / 2;
    localNav.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  const setActive = (id) => {
    navLinks.forEach((link) => {
      const on = link.getAttribute('href') === `#${id}`;
      link.classList.toggle('active', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    const section = document.getElementById(id);
    if (toolbarTitle && section) toolbarTitle.textContent = section.dataset.title || '';
    centerPill(id);
  };

  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); });
    }, { rootMargin: '-35% 0px -60% 0px' });
    sections.forEach((section) => spy.observe(section));
  }

  // ---- Reveal on scroll, staggered within each group ----
  const revealables = [...document.querySelectorAll('.reveal')];
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealables.forEach((el) => el.classList.add('in'));
  } else {
    const groups = new Map();
    revealables.forEach((el) => {
      const siblings = groups.get(el.parentElement) || [];
      siblings.push(el);
      groups.set(el.parentElement, siblings);
      el.style.setProperty('--delay', `${Math.min(siblings.length - 1, 5) * 0.06}s`);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    revealables.forEach((el) => io.observe(el));
  }

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
