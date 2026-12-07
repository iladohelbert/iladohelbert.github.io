import { allowsMotion } from './motion.js';

export function startSignalField() {
  const canvas = document.querySelector('[data-signal-field]');
  const context = canvas?.getContext('2d');
  if (!context) return;
  const desktop = matchMedia('(min-width: 52rem) and (pointer: fine)');
  let width, height, points, light;
  let frame = 0;
  let lastPaint = 0;
  let pointer;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, desktop.matches ? 1.5 : 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = desktop.matches ? Math.min(38,Math.max(22,Math.floor(width / 42))) : Math.min(12,Math.max(6,Math.floor(width / 60)));
    points = Array.from({length: count}, (_, index) => ({
      x: (index * .618 + .05) % 1, y: (index * .421 + .1) % 1, phase: index * 1.2
    }));
    paint(0);
  }

  function paint(t) {
    context.clearRect(0, 0, width, height);
    const primary = light ? '46,97,163' : '63,148,234';
    const accent = light ? '91,65,164' : '113,132,255';
    const glowX = (pointer?.x ?? width * .66) + Math.sin(t * .00015) * width * .1;
    const glowY = (pointer?.y ?? height * .35) + Math.cos(t * .00012) * height * .07;
    const glow = context.createRadialGradient(glowX, glowY, 0, glowX, glowY, Math.max(width, height) * .68);
    glow.addColorStop(0, `rgba(${primary},${light ? .15 : .18})`);
    glow.addColorStop(1, `rgba(${accent},0)`);
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
    context.beginPath();
    const spacing = desktop.matches ? 68 : 52;
    for (let x = spacing; x < width; x += spacing) { context.moveTo(x,0); context.lineTo(x,height); }
    for (let y = spacing; y < height; y += spacing) { context.moveTo(0,y); context.lineTo(width,y); }
    context.strokeStyle = `rgba(${primary},.085)`;
    context.lineWidth = 1;
    context.stroke();

    const actual = points.map(({x,y,phase}) => ({
      x: x * width + Math.sin(t * .00019 + phase) * 21,
      y: y * height + Math.cos(t * .00017 + phase) * 17
    }));
    const radius = desktop.matches ? 155 : 94;
    for (const [index, point] of actual.entries()) {
      for (let next = index + 1; next < actual.length; next += 1) {
        const other = actual[next];
        const distance = Math.hypot(other.x - point.x, other.y - point.y);
        if (distance > radius) continue;
        context.beginPath();
        context.moveTo(point.x, point.y);
        context.lineTo(other.x, other.y);
        context.strokeStyle = `rgba(${primary},${(1 - distance / radius) * .25})`;
        context.stroke();
      }
      context.beginPath();
      context.arc(point.x, point.y, index % 7 === 0 ? 2 : 1, 0, Math.PI * 2);
      context.fillStyle = `rgba(${primary},.44)`;
      context.fill();
    }
  }

  function render(now) {
    if (now - lastPaint > (desktop.matches ? 32 : 47)) {
      paint(now);
      lastPaint = now;
    }
    frame = requestAnimationFrame(render);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (document.hidden) return;
    light = document.documentElement.dataset.theme === 'light';
    if (allowsMotion()) frame = requestAnimationFrame(render);
    else { pointer = null; paint(0); }
  }

  light = document.documentElement.dataset.theme === 'light';
  resize();
  schedule();
  new ResizeObserver(resize).observe(canvas);
  desktop.addEventListener('change',resize);
  new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('portfolio-motion', schedule);
  document.addEventListener('pointermove', (event) => {
    if (allowsMotion() && desktop.matches) pointer = { x: event.clientX, y: event.clientY };
  }, {passive:true});
  document.documentElement.addEventListener('pointerleave', () => { pointer = null; });
}
