import { allowsMotion, showMotion } from './motion.js';

function kitchen(root) {
  const input = (name) => root.querySelector(`[data-sensor="${name}"]`);
  const state = new Map([...root.querySelectorAll('[data-sim-state]')].map((element) => [element.dataset.simState,element]));
  const status = root.querySelector('[data-sim-status]');
  const timers = new Map();
  const lights = { sink: false, cooking: false };

  function show(name, on) {
    state.get(name).textContent = on ? 'On' : 'Off';
    root.querySelector(`[data-kitchen-light="${name}"]`)?.toggleAttribute('data-on',on);
  }

  function setLight(name, wanted, emergency) {
    if (wanted || emergency) {
      clearTimeout(timers.get(name));
      timers.delete(name);
      lights[name] = wanted;
      show(name,wanted);
    } else if (lights[name] && !timers.has(name)) {
      timers.set(name,setTimeout(() => {
        timers.delete(name);
        lights[name] = false;
        show(name,false);
      },2000));
    } else if (!lights[name]) show(name,false);
  }

  function update() {
    const distance = Number(input('distance').value);
    const temp = Number(input('temperature').value);
    const gas = Number(input('gas').value);
    const invalid = input('invalid').checked;
    const emergency = invalid || temp >= 50 || gas <= 400;
    const labels = {distance:`${distance} cm`,temperature:invalid ? 'Invalid' : `${temp} °C`,gas:String(gas)};
    for (const [id,value] of Object.entries(labels)) {
      root.querySelector(`output[for="${input(id).id}"]`).value = value;
    }
    const causes = [];
    if (invalid) causes.push('invalid temperature reading');
    else if (temp >= 50) causes.push('temperature threshold');
    if (gas <= 400) causes.push('gas ADC threshold');
    const message = emergency ? `Alert · ${causes.join(' and ')}` : 'Normal operation';
    if (status.textContent !== message) status.textContent = message;
    setLight('sink', !emergency && distance < 25, emergency);
    setLight('cooking', !emergency && distance >= 17 && distance < 25, emergency);
    show('stove',!emergency);
    show('fan',emergency);
    show('buzzer',emergency);
  }
  root.addEventListener('input',update);
  update();
}

function lineFollower(root) {
  const track = root.querySelector('[data-track]');
  const bot = root.querySelector('[data-robot]');
  const length = track.getTotalLength();
  const start = root.querySelector('[data-line-start]');
  const status = root.querySelector('[data-sim-status]');
  const states = [...root.querySelectorAll('[data-line-state]')];
  let distance = 0;
  let frame = 0;
  let timer;
  let running = false;
  let visible = true;
  let previous;

  function paint() {
    const point = track.getPointAtLength(distance);
    const next = track.getPointAtLength((distance + 2) % length);
    const angle = Math.atan2(next.y - point.y,next.x - point.x);
    const offset = Math.sin(distance / 31) * 8;
    const x = point.x - Math.sin(angle) * offset;
    const y = point.y + Math.cos(angle) * offset;
    bot.setAttribute('transform',`translate(${x} ${y}) rotate(${angle * 180 / Math.PI})`);
    const left = offset > 4;
    const right = offset < -4;
    const statesToShow = [left ? 'Dark' : 'Light', right ? 'Dark' : 'Light', left ? 'Reverse / Forward' : right ? 'Forward / Reverse' : 'Forward / Forward'];
    states.forEach((element,index) => { if (element.textContent !== statesToShow[index]) element.textContent = statesToShow[index]; });
  }

  function step(now) {
    if (previous !== undefined) distance = (distance + Math.min(now - previous,50) * .092) % length;
    previous = now;
    paint();
    frame = requestAnimationFrame(step);
  }

  function synchronize() {
    cancelAnimationFrame(frame);
    clearInterval(timer);
    previous = undefined;
    if (!running || !visible || document.hidden) return;
    if (allowsMotion()) frame = requestAnimationFrame(step);
    else timer = setInterval(() => { distance = (distance + 16) % length; paint(); },240);
  }

  start.addEventListener('click', () => {
    running = !running;
    start.textContent = running ? 'Pause' : 'Start';
    status.textContent = running ? 'Tracking the line' : 'Paused';
    synchronize();
  });
  root.querySelector('[data-line-reset]').addEventListener('click', () => {
    running = false;
    start.textContent = 'Start';
    status.textContent = 'Ready';
    distance = 0;
    synchronize();
    paint();
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; synchronize(); }).observe(root);
  document.addEventListener('visibilitychange',synchronize);
  document.addEventListener('portfolio-motion',synchronize);
  paint();
}

function sumo(root) {
  const bot = root.querySelector('[data-sumo-bot]');
  const opponent = root.querySelector('.sumo-opponent');
  const status = root.querySelector('[data-sim-status]');
  const states = {
    search: ['translate(150px,170px) rotate(-55deg)','Search · No opponent in range. The robot scans for a target.'],
    detect: ['translate(215px,157px) rotate(-2deg)','Opponent detected · The Sharp IR distance sensor reports the opposing robot.'],
    push: ['translate(288px,155px) rotate(0deg)','Push · The drive motors move the robot toward the opponent.'],
    escape: ['translate(210px,228px) rotate(-28deg)','Boundary detected · A line sensor detects the ring edge. The robot backs away and turns.']
  };
  const buttons = [...root.querySelectorAll('[data-sumo]')];
  let maneuver;
  function show(mode) {
    const [pose,message] = states[mode];
    maneuver?.cancel();
    bot.style.transform = pose;
    opponent.style.transform = mode === 'push' ? 'translateX(24px)' : '';
    if (mode === 'escape') maneuver = showMotion(bot,[
      {transform:'translate(175px,262px) rotate(130deg)',offset:0},
      {transform:'translate(210px,228px) rotate(130deg)',offset:.55},
      {transform:pose,offset:1}
    ],{duration:680});
    status.textContent = message;
    buttons.forEach((button) => button.setAttribute('aria-pressed',String(button.dataset.sumo === mode)));
  }
  buttons.forEach((button) => button.addEventListener('click', () => show(button.dataset.sumo)));
  root.querySelector('[data-sumo-reset]').addEventListener('click', () => show('search'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) maneuver?.cancel(); });
  document.addEventListener('portfolio-motion', () => { if (!allowsMotion()) maneuver?.cancel(); });
  show('search');
}

export function mountSimulation(root) {
  root.hidden = false;
  const render = {kitchsense:kitchen,line:lineFollower,sumo}[root.dataset.simulation];
  render?.(root);
}
