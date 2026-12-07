import { setupNavigation } from './navigation.js';
import { setupFilters } from './filters.js';
import { setupPreviews } from './gallery.js';
import { initMotion } from './motion.js';
import { initExplorers } from './explorers.js';
import { initCommands } from './commands.js';
import { mobileViewport } from './viewport.js';

setupNavigation();
setupFilters();
setupPreviews();
initMotion(document.querySelector('[data-interests]')?.dataset.interests.split('|') ?? []);
initExplorers();
initCommands();

let mobileRequested = false;
function loadMobile() {
  if (!mobileViewport.matches || mobileRequested) return;
  mobileRequested = true;
  import('./mobile.js').then(({initMobile}) => initMobile()).catch(() => { mobileRequested = false; });
}
loadMobile();
mobileViewport.addEventListener('change',loadMobile);

const startBackground = () => import('./signal-field.js').then(({startSignalField}) => startSignalField()).catch(() => {
  document.querySelector('[data-signal-field]')?.remove();
});
if ('requestIdleCallback' in window) requestIdleCallback(startBackground, {timeout:850});
else setTimeout(startBackground,0);

const simulations = document.querySelectorAll('[data-simulation]');
for (const simulation of simulations) {
  const mount = () => import('./simulations.js').then(({mountSimulation}) => mountSimulation(simulation)).catch(() => {
    simulation.hidden = true;
    simulation.parentElement.querySelector('[data-simulation-fallback]').hidden = false;
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      mount();
    }, {rootMargin:'350px'});
    observer.observe(simulation.closest('.simulation-section'));
  } else mount();
}

function ensureCredentialTarget() {
  if (!location.hash.startsWith('#credential-')) return;
  const certificate = document.getElementById(location.hash.slice(1));
  if (!certificate) return;
  if (certificate.closest('[data-filter-item]').hidden) document.querySelector('#certifications [data-filter="all"]').click();
  const group = certificate.closest('details');
  if (group) group.open = true;
  requestAnimationFrame(() => certificate.scrollIntoView({ block: 'start', behavior: 'instant' }));
}
addEventListener('hashchange', ensureCredentialTarget);
ensureCredentialTarget();


