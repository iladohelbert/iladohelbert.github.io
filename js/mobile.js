import { mobileViewport } from './viewport.js';
import { allowsMotion } from './motion.js';

const root = document.documentElement;
const sheetState = 'portfolioMobileMore';

function mobileDock() {
  const dock = document.querySelector('[data-mobile-dock]');
  const sheet = document.querySelector('#mobile-more');
  if (!dock || !sheet?.showModal) return;
  const tabs = [...dock.querySelectorAll('[data-dock-tab]')];
  const more = tabs.at(-1);
  let selected = document.body.classList.contains('project-document') ? 'projects'
    : document.body.classList.contains('portfolio-home') ? 'home' : 'more';
  let afterClose;
  let leaving = false;

  function highlight() {
    const index = Math.max(0,tabs.findIndex((tab) => tab.dataset.dockTab === selected));
    const active = index === 0 && selected !== 'home' ? tabs.length - 1 : index;
    dock.style.setProperty('--active-tab', String(active));
    tabs.forEach((tab, i) => {
      tab.toggleAttribute('data-active', i === active);
      if (i === active) tab.setAttribute('aria-current','location');
      else tab.removeAttribute('aria-current');
    });
  }

  function open() {
    if (!mobileViewport.matches || sheet.open) return;
    more.setAttribute('aria-expanded','true');
    sheet.showModal();
  }

  function finish() {
    const action = afterClose;
    afterClose = undefined;
    const close = () => {
      leaving = false;
      sheet.close();
      more.setAttribute('aria-expanded','false');
      if (!dock.hidden) more.focus({preventScroll:true});
      // A history traversal restores its old scroll position after popstate.
      if (action) requestAnimationFrame(action);
    };
    if (!action && allowsMotion() && sheet.open && sheet.animate) {
      leaving = true;
      sheet.animate([{opacity:1,translate:'0 0'},{opacity:.4,translate:'0 16px'}],{duration:145,easing:'ease-in'}).finished.then(close,close);
    } else close();
  }

  function dismiss(action) {
    if (!sheet.open || leaving) return;
    leaving = true;
    afterClose = action;
    if (history.state?.[sheetState]) history.back();
    else finish();
  }

  function resize() {
    const on = mobileViewport.matches;
    dock.hidden = !on;
    root.toggleAttribute('data-mobile-dock-ready',on);
    if (!on && sheet.open) dismiss();
    if (on && history.state?.[sheetState]) open();
    highlight();
  }

  more.addEventListener('click', () => {
    if (!history.state?.[sheetState]) history.pushState({...history.state,[sheetState]:true},'');
    open();
  });
  sheet.querySelector('[data-close-more]').addEventListener('click',() => dismiss());
  sheet.addEventListener('cancel',(event) => { event.preventDefault(); dismiss(); });
  sheet.addEventListener('click',(event) => {
    if (event.target === sheet && event.clientY < sheet.getBoundingClientRect().top) dismiss();
    const tool = event.target.closest('[data-mobile-tool]');
    if (tool) dismiss(() => document.dispatchEvent(new CustomEvent('portfolio-open-tool',{
      detail:{ name:tool.dataset.mobileTool, opener:more }
    })));
    const link = event.target.closest('.sheet-links a');
    if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (link.target === '_blank') { dismiss(); return; }
    event.preventDefault();
    dismiss(() => {
      if (link.pathname === location.pathname && link.hash) {
        location.hash = link.hash;
        const section = document.getElementById(link.hash.slice(1));
        if (section) {
          section.tabIndex = -1;
          section.focus({preventScroll:true});
          section.scrollIntoView({block:'start'});
        }
      } else location.assign(link.href);
    });
  });
  addEventListener('popstate',() => {
    if (history.state?.[sheetState]) open();
    else if (sheet.open) finish();
  });
  document.addEventListener('portfolio-section',(event) => {
    selected = event.detail;
    highlight();
  });
  if (document.body.classList.contains('portfolio-home')) {
    selected = document.querySelector('#primary-nav [aria-current]')?.hash.slice(1) || 'home';
  }
  mobileViewport.addEventListener('change',resize);
  addEventListener('pageshow',resize);
  resize();
}

function configureRails() {
  for (const region of document.querySelectorAll('[data-mobile-rail]')) {
    const controls = region.querySelector('[data-rail-controls]');
    const track = region.querySelector('[data-rail-track]');
    const slides = [...track.children];
    if (!controls || slides.length < 2) continue;
    const previous = controls.querySelector('[data-rail-prev]');
    const next = controls.querySelector('[data-rail-next]');
    const status = controls.querySelector('[data-rail-position]');
    let active = 0;
    let frame;

    function measure() {
      frame = undefined;
      if (!mobileViewport.matches) return;
      const edge = track.getBoundingClientRect().left;
      let minDistance = Infinity;
      slides.forEach((slide,index) => {
        const distance = Math.abs(slide.getBoundingClientRect().left - edge);
        if (distance < minDistance) { minDistance = distance; active = index; }
      });
      previous.disabled = active === 0;
      next.disabled = active === slides.length - 1;
      const message = `${active+1} of ${slides.length}`;
      if (status.textContent !== message) status.textContent = message;
    }

    function move(step) {
      const target = slides[Math.max(0,Math.min(slides.length-1,active+step))];
      const left = target.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
      track.scrollTo({left,behavior:allowsMotion() ? 'smooth' : 'instant'});
    }

    function resize() {
      controls.hidden = !mobileViewport.matches;
      if (mobileViewport.matches) {
        track.tabIndex = 0;
        track.setAttribute('aria-label',controls.getAttribute('aria-label').replace(' controls',''));
      } else {
        track.removeAttribute('tabindex');
        track.removeAttribute('aria-label');
      }
      measure();
    }

    track.addEventListener('scroll',() => { frame ??= requestAnimationFrame(measure); },{passive:true});
    track.addEventListener('keydown',(event) => {
      if (event.target !== track || !mobileViewport.matches || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    });
    previous.addEventListener('click',() => move(-1));
    next.addEventListener('click',() => move(1));
    mobileViewport.addEventListener('change',resize);
    new ResizeObserver(resize).observe(track);
    resize();
  }
}

function aboutDisclosures() {
  const articles = [...document.querySelectorAll('.about-grid article')].slice(1);
  for (const [index, card] of articles.entries()) {
    const title = card.querySelector('h3');
    const body = card.querySelector('p');
    if (!title || !body) continue;
    const control = document.createElement('button');
    const contentId = `about-copy-${index}`;
    body.id = contentId;
    control.type = 'button';
    control.className = 'mobile-about-toggle';
    control.textContent = title.textContent;
    const indicator = document.createElement('span');
    indicator.className = 'mobile-about-indicator';
    indicator.setAttribute('aria-hidden','true');
    control.append(indicator);
    control.setAttribute('aria-controls',contentId);
    title.after(control);
    let open = index === 0;

    function render() {
      const mobile = mobileViewport.matches;
      title.hidden = mobile;
      control.hidden = !mobile;
      body.hidden = mobile && !open;
      control.setAttribute('aria-expanded',String(open));
    }
    control.addEventListener('click',() => { open = !open; render(); });
    mobileViewport.addEventListener('change',render);
    render();
  }
}

export function initMobile() {
  mobileDock();
  configureRails();
  aboutDisclosures();

  if (window.visualViewport) {
    const viewport = window.visualViewport;
    const syncHeight = () => {
      if (mobileViewport.matches && Math.abs(viewport.scale-1)<.02) {
        root.style.setProperty('--view-height',`${Math.round(viewport.height)}px`);
        root.style.setProperty('--view-top',`${Math.round(viewport.offsetTop)}px`);
      } else {
        root.style.removeProperty('--view-height');
        root.style.removeProperty('--view-top');
      }
    };
    viewport.addEventListener('resize',syncHeight,{passive:true});
    viewport.addEventListener('scroll',syncHeight,{passive:true});
    mobileViewport.addEventListener('change',syncHeight);
    syncHeight();
  }
}
