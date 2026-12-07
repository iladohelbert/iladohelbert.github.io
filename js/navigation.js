import { mobileViewport } from './viewport.js';

export function setupNavigation() {
  const header = document.querySelector('[data-masthead]');
  const menu = document.querySelector('[data-menu-button]');
  const nav = document.querySelector('#primary-nav');
  const homeLinks = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const sections = homeLinks.map((link) => document.getElementById(link.hash.slice(1)));
  const caseLinks = [...document.querySelectorAll('.case-nav a')];
  const caseSections = caseLinks.map((link) => document.getElementById(link.hash.slice(1)));
  const progress = header.querySelector('[data-reading-progress]');
  const floatingTop = document.querySelector('[data-floating-top]');
  const timeline = document.querySelector('[data-timeline]');
  progress.hidden = false;

  function setMenu(open, returnFocus = false) {
    header.toggleAttribute('data-menu-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    if (returnFocus) menu.focus();
  }

  header.setAttribute('data-menu-ready', '');
  menu.hidden = false;
  menu.addEventListener('click', () => setMenu(!header.hasAttribute('data-menu-open')));
  nav.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || !header.hasAttribute('data-menu-open')) return;
    setMenu(false);
    if (homeLinks.includes(link)) {
      const target = document.getElementById(link.hash.slice(1));
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  });
  document.addEventListener('click', (event) => {
    if (header.hasAttribute('data-menu-open') && !header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.hasAttribute('data-menu-open')) setMenu(false, true);
  });
  mobileViewport.addEventListener('change', () => setMenu(false));

  let previousIndex = homeLinks.findIndex((link) => link.hasAttribute('aria-current'));
  let previousCase = -1;
  let queuedFrame;

  function updateCurrent() {
    const threshold = header.getBoundingClientRect().bottom + 32;
    const scrollLimit = document.documentElement.scrollHeight - window.innerHeight;
    if (document.documentElement.hasAttribute('data-mobile-dock-ready')) header.toggleAttribute('data-scrolled',scrollY>16);
    progress.style.setProperty('--reading', String(Math.max(0, Math.min(1, window.scrollY / (scrollLimit || 1)))));
    floatingTop.hidden = window.scrollY < 700;
    if (timeline) {
      const bounds = timeline.getBoundingClientRect();
      const mobile = document.documentElement.hasAttribute('data-mobile-dock-ready');
      const length = mobile ? bounds.height : Math.min(260, Math.max(160, bounds.height));
      const completion = Math.max(0,Math.min(1,(window.innerHeight * .82 - bounds.top) / Math.max(1,length)));
      timeline.style.setProperty('--timeline-progress', String(completion));
      [...timeline.children].forEach((milestone, index) => {
        milestone.toggleAttribute('data-reached', completion >= (mobile ? milestone.offsetTop / Math.max(1,length) : index / 3));
      });
    }

    if (caseSections.length) {
      let active = -1;
      caseSections.forEach((section, index) => {
        if (section.getBoundingClientRect().top <= threshold) active = index;
      });
      if (active !== previousCase) {
        caseLinks[previousCase]?.removeAttribute('aria-current');
        caseLinks[active]?.setAttribute('aria-current','location');
        previousCase = active;
      }
    }
    if (!sections.length) return;
    let index = 0;

    sections.forEach((section, position) => {
      if (section.getBoundingClientRect().top <= threshold) index = position;
    });

    if (Math.ceil(window.scrollY) >= scrollLimit) {
      const requested = homeLinks.findIndex((link) => link.hash === window.location.hash);
      // Several near-bottom sections may share one reachable anchor position.
      if (sections[requested]?.getBoundingClientRect().top >= threshold - 10) index = requested;
      else if (scrollLimit > 0) index = sections.length - 1;
    }

    if (previousIndex !== index) {
      homeLinks[previousIndex]?.removeAttribute('aria-current');
      homeLinks[index].setAttribute('aria-current', 'location');
      previousIndex = index;
      document.dispatchEvent(new CustomEvent('portfolio-section',{detail:sections[index].id}));
    }
    if (homeLinks[index].offsetWidth && !mobileViewport.matches) {
      nav.setAttribute('data-indicator','');
      nav.style.setProperty('--nav-x', `${homeLinks[index].offsetLeft}px`);
      nav.style.setProperty('--nav-width', `${homeLinks[index].offsetWidth}px`);
    } else nav.removeAttribute('data-indicator');
  }

  function queueUpdate() {
    if (queuedFrame !== undefined) return;
    queuedFrame = requestAnimationFrame(() => {
      queuedFrame = undefined;
      updateCurrent();
    });
  }

  updateCurrent();
  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate);
  window.addEventListener('load', queueUpdate);
  window.addEventListener('hashchange', queueUpdate);
  window.addEventListener('pageshow', queueUpdate);

  floatingTop.addEventListener('click', () => {
    const first = header.querySelector('.brand');
    first.focus({preventScroll:true});
  });
}
