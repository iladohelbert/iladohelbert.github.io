export const allowsMotion = () => document.documentElement.dataset.motion !== 'reduce';
const easing = 'cubic-bezier(.22,.74,.24,1)';

export function showMotion(element, keyframes, options = {}) {
  if (allowsMotion() && element?.animate) return element.animate(keyframes, { duration: 300, easing, ...options });
}

function opening() {
  const hero = document.querySelector('.hero');
  if (!hero || !allowsMotion()) return;
  try {
    if (sessionStorage.getItem('helbert-intro')) return;
    sessionStorage.setItem('helbert-intro', 'seen');
  } catch { /* The nonblocking reveal can still play. */ }
  const words = [...hero.querySelectorAll('[data-hero-reveal]')];
  showMotion(document.querySelector('.masthead .brand img'), [{ opacity: .52, scale: .82 }, { opacity: 1, scale: 1 }], { duration: 360 });
  showMotion(hero.querySelector('.portrait-orbit'), [{opacity:.24,scale:.94},{opacity:1,scale:1}],{duration:620,delay:80,fill:'backwards'});
  words.forEach((element, index) => showMotion(element, [
    { opacity: .62, translate: '0 18px' }, { opacity: 1, translate: '0 0' }
  ], { delay: index * 32, duration: 580, fill: 'backwards' }));
}

function pointerEffects() {
  const capability = matchMedia('(hover: hover) and (pointer: fine)');
  let element;
  let magnetic;
  let frame = 0;
  let point;

  function resetTarget(target) {
    if (!target) return;
    for (const name of ['--spot-visible','--rx','--ry','--orbit-x','--orbit-y','--mag-x','--mag-y']) target.style.removeProperty(name);
  }

  function render() {
    frame = 0;
    if (!allowsMotion() || !capability.matches || !point) return;
    for (const target of [element, magnetic]) {
      if (!target) continue;
      const bounds = target.getBoundingClientRect();
      const x = Math.max(0, Math.min(bounds.width, point.clientX - bounds.left));
      const y = Math.max(0, Math.min(bounds.height, point.clientY - bounds.top));
      const dx = x / bounds.width - .5;
      const dy = y / bounds.height - .5;
      target.style.setProperty('--spot-x', `${x}px`);
      target.style.setProperty('--spot-y', `${y}px`);
      target.style.setProperty('--spot-visible', '.85');
      target.style.setProperty('--rx', `${-dy * 4}deg`);
      target.style.setProperty('--ry', `${dx * 4}deg`);
      target.style.setProperty('--orbit-x', `${dx * 16}px`);
      target.style.setProperty('--orbit-y', `${dy * 12}px`);
      target.style.setProperty('--mag-x', `${dx * 9}px`);
      target.style.setProperty('--mag-y', `${dy * 6}px`);
    }
  }

  document.addEventListener('pointermove', (event) => {
    if (!allowsMotion() || !capability.matches) return;
    const next = event.target.closest?.('[data-spotlight],[data-portrait]');
    const nextMagnetic = event.target.closest?.('[data-magnetic]');
    if (next !== element) resetTarget(element);
    if (nextMagnetic !== magnetic) resetTarget(magnetic);
    element = next;
    magnetic = nextMagnetic;
    if (!element && !magnetic) return;
    point = event;
    if (!frame) frame = requestAnimationFrame(render);
  }, { passive: true });

  function reset() {
    resetTarget(element);
    resetTarget(magnetic);
    element = magnetic = point = null;
  }
  document.documentElement.addEventListener('pointerleave', reset);
  document.addEventListener('portfolio-motion', reset);
}

function observeMotion() {
  if (!('IntersectionObserver' in window)) return;
  const shown = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const element = entry.target;
      if (!entry.isIntersecting) continue;
      shown.unobserve(element);
      if (element.hasAttribute('data-counter') && allowsMotion()) {
        const total = Number(element.dataset.counter);
        const start = performance.now();
        function count(now) {
          const progress = Math.min(1, (now - start) / 650);
          element.textContent = allowsMotion() ? Math.round(total * (1 - (1 - progress) ** 3)) : total;
          if (progress < 1 && allowsMotion()) requestAnimationFrame(count);
        }
        requestAnimationFrame(count);
      } else {
        const isImage = element.hasAttribute('data-image-reveal');
        showMotion(element, isImage
          ? [{ clipPath: 'inset(0 8% 0 0)', opacity: .84 }, { clipPath: 'inset(0)', opacity: 1 }]
          : [{ opacity: .62, translate: '0 18px' }, { opacity: 1, translate: '0 0' }],
        { duration: 620, delay: (entry.target.dataset.order ?? 0) * 45, fill: 'backwards' });
      }
    }
  }, { threshold: .12 });
  document.querySelectorAll('[data-entrance],[data-image-reveal],[data-counter]').forEach((target) => {
    target.dataset.order = Array.from(target.parentElement.children).indexOf(target) % 4;
    shown.observe(target);
  });

  const tracks = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) target.toggleAttribute('data-onscreen', isIntersecting);
  });
  document.querySelectorAll('.marquee,[data-portrait],[data-circuit]').forEach((target) => tracks.observe(target));
}

function rotateInterests(interests) {
  const target = document.querySelector('[data-interest]');
  if (!target || !interests.length || !('IntersectionObserver' in window)) return;
  let active = false;
  let timer;
  let index = 0;

  function schedule() {
    clearTimeout(timer);
    if (!active || document.hidden || !allowsMotion()) return;
    timer = setTimeout(() => {
      index = (index + 1) % interests.length;
      target.textContent = interests[index];
      showMotion(target, [{ opacity: .5, translate: '0 .32rem' }, { opacity: 1, translate: '0' }]);
      schedule();
    }, 2700);
  }

  new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    schedule();
  }).observe(target);
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('portfolio-motion', schedule);
}

export function initMotion(interests) {
  opening();
  pointerEffects();
  observeMotion();
  rotateInterests(interests);
  document.addEventListener('portfolio-motion', () => {
    if (!allowsMotion()) document.getAnimations().forEach((animation) => animation.cancel());
  });
  document.addEventListener('visibilitychange', () => document.documentElement.toggleAttribute('data-document-hidden',document.hidden));
}
