import { allowsMotion, showMotion } from './motion.js';
import { listenForSwipe, mobileViewport } from './viewport.js';

function configureSkills() {
  const console = document.querySelector('[data-skills]');
  if (!console) return;
  const group = console.querySelector('.skill-controls');
  const buttons = [...group.querySelectorAll('button')];
  const categories = [...console.querySelectorAll('[data-skill-category]')];
  const swipeControls = console.querySelector('.mobile-skill-controls');
  const previous = swipeControls.querySelector('[data-skill-prev]');
  const next = swipeControls.querySelector('[data-skill-next]');
  const position = swipeControls.querySelector('[data-skill-position]');
  let selected = 0;

  function select(index, animate = true) {
    if (index < 0 || index >= categories.length) return;
    selected = index;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    categories.forEach((category, i) => { category.hidden = i !== index; });
    previous.disabled = index === 0;
    next.disabled = index === categories.length - 1;
    position.textContent = `${index + 1} of ${categories.length}`;
    if (mobileViewport.matches) {
      const strip = group.getBoundingClientRect();
      const target = buttons[index].getBoundingClientRect();
      const offset = target.left < strip.left ? target.left - strip.left
        : target.right > strip.right ? target.right - strip.right : 0;
      if (offset) group.scrollBy({ left:offset, behavior:allowsMotion() ? 'smooth' : 'instant' });
    }
    if (animate) showMotion(categories[index], [{ opacity: .45, translate: '0 7px' }, { opacity: 1, translate: '0' }]);
  }
  buttons.forEach((button, index) => button.addEventListener('click', () => select(index)));
  group.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    const current = buttons.indexOf(document.activeElement);
    if (current < 0) return;
    event.preventDefault();
    const direction = ['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : -1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
      : (current + direction + buttons.length) % buttons.length;
    buttons[next].focus();
    select(next);
  });
  group.hidden = false;
  function findSkill() {
    if (!location.hash.startsWith('#skill-item-')) return false;
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return false;
    select(categories.indexOf(target.closest('[data-skill-category]')), false);
    if (target.matches('details')) target.open = true;
    requestAnimationFrame(() => target.scrollIntoView({block:'start',behavior:'instant'}));
    return true;
  }
  if (!findSkill()) select(0, false);
  addEventListener('hashchange',findSkill);
  const sync = () => { swipeControls.hidden = !mobileViewport.matches; select(selected,false); };
  previous.addEventListener('click',() => select(selected - 1));
  next.addEventListener('click',() => select(selected + 1));
  listenForSwipe(console.querySelector('.skill-display'), direction => select(selected + direction), () => mobileViewport.matches);
  mobileViewport.addEventListener('change',sync);
  sync();

}

function configureCircuit() {
  const board = document.querySelector('[data-circuit]');
  if (!board) return;
  const links = [...board.querySelectorAll('[data-circuit-node]')];
  const details = [...document.querySelectorAll('[data-circuit-info]')];
  const traces = [...board.querySelectorAll('[data-trace]')];
  function select(key, animate = false) {
    links.forEach((link) => {
      if (link.dataset.circuitNode === key) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    traces.forEach((trace) => trace.toggleAttribute('data-live', trace.dataset.trace === key));
    details.forEach((panel) => {
      panel.hidden = panel.dataset.circuitInfo !== key;
      if (!panel.hidden && animate) showMotion(panel, [{ opacity: .46 }, { opacity: 1 }]);
    });
  }
  function followHash() {
    const requested = links.find((link) => link.hash === location.hash);
    select(requested?.dataset.circuitNode ?? 'software');
  }
  links.forEach((link) => link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    select(link.dataset.circuitNode, true);
  }));
  addEventListener('hashchange', followHash);
  followHash();
}

function configureCarousel() {
  const slider = document.querySelector('[data-carousel]');
  if (!slider) return;
  const section = slider.closest('[data-filter-region]');
  const stage = slider.querySelector('[data-carousel-stage]');
  const position = slider.querySelector('[data-credential-position]');
  const prev = slider.querySelector('[data-credential-prev]');
  const next = slider.querySelector('[data-credential-next]');
  let slides = [];
  let index = 0;

  function draw(direction = 0) {
    const original = slides[index];
    if (!original) { slider.hidden = true; return; }
    const slide = original.cloneNode(true);
    slide.removeAttribute('id');
    slide.removeAttribute('data-entry');
    slide.setAttribute('aria-label', `Credential ${index + 1} of ${slides.length}`);
    stage.replaceChildren(slide);
    position.textContent = `${index + 1} of ${slides.length}`;
    slider.style.setProperty('--credential-progress', String((index + 1) / slides.length));
    prev.disabled = next.disabled = slides.length < 2;
    slider.hidden = false;
    if (direction) showMotion(slide, [{ opacity: .48, translate: `${Math.sign(direction) * 20}px 0` }, { opacity: 1, translate: '0' }], {duration:380});
  }

  function refresh() {
    const current = slides[index]?.id;
    slides = [...section.querySelectorAll('[data-entry]')].filter((card) => !card.closest('[data-filter-item]').hidden);
    index = Math.max(0, slides.findIndex((slide) => slide.id === current));
    draw();
  }

  function move(change) {
    if (slides.length < 2) return;
    index = (index + change + slides.length) % slides.length;
    draw(change);
  }

  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  slider.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  listenForSwipe(stage, move, () => slides.length > 1);
  section.addEventListener('portfolio-filter', refresh);
  refresh();
}

export function initExplorers() {
  configureSkills();
  configureCircuit();
  configureCarousel();
}
