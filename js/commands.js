import { showMotion } from './motion.js';

const site = new URL('../', import.meta.url);
const hrefFor = (path) => new URL(path, site).href;
const home = (id) => hrefFor(`index.html#${id}`);
const projectLink = (id) => hrefFor(`projects/${id}/index.html`);
const skillLink = (title) => home('skill-item-' + title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));
let catalogRequest;
const loadCatalog = () => catalogRequest ??= import('./portfolio-catalog.js').then(({default:data}) => data).catch((error) => {
  catalogRequest = undefined;
  throw error;
});

function configureDialog(dialog) {
  let opener;
  dialog.addEventListener('close', () => opener?.focus());
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    dialog.close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && (event.clientY < dialog.getBoundingClientRect().top || event.clientY > dialog.getBoundingClientRect().bottom ||
      event.clientX < dialog.getBoundingClientRect().left || event.clientX > dialog.getBoundingClientRect().right)) dialog.close();
  });
  return (source) => {
    if (dialog.open) return;
    opener = source instanceof HTMLElement ? source : document.activeElement;
    dialog.showModal();
  };
}

function menuResults(data) {
  return [
    ...data.sections.map(([id,title]) => ({title,category:'Section',href:home(id)})),
    ...data.projects.map(({id,title,category,technologies,team}) => ({title,category:'Project',href:projectLink(id),
      keywords:[category,...technologies,...(team ? ['group project',...team] : [])]})),
    ...data.profile.skills.flatMap(([title,,skills]) => skills.map((name) => ({title:name,category:'Skill',href:skillLink(name),keywords:[title]}))),
    ...data.profile.languages.map((title) => ({title,category:'Language',href:skillLink(title)})),
    ...data.certificates.map(({id,title,provider}) => ({title,category:'Credential',href:home(`credential-${id}`),keywords:[provider]})),
    {title:'View Résumé',category:'Document',href:hrefFor('resume/index.html'),keywords:['cv','resume']},
    {title:'Download Résumé',category:'Document',href:hrefFor('assets/documents/helbert-ilado-resume.pdf'),download:true,keywords:['pdf','cv','resume']},
    ...data.channels.map(({name,href,external,icon}) => ({title:name,category:'Contact',href,external,keywords:icon === 'email' ? ['gmail','compose'] : []}))
  ];
}

const searchable = value => value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();

function matchScore(entry, query) {
  if (!query) return 1;
  const label = searchable(entry.title);
  const words = query.split(/\s+/);
  const text = searchable([entry.title, entry.category, ...(entry.keywords ?? [])].join(' '));
  const tokens = text.split(/[^a-z0-9+]+/);
  let points = 0;
  for (const term of words) {
    if (label.includes(term)) points += 4;
    else if (text.includes(term)) points += 2;
    else if (term.length >= 3 && tokens.some(token => {
      if (token.length - term.length > 3 || token[0] !== term[0]) return false;
      let index = 0;
      for (const letter of token) if (term[index] === letter) index += 1;
      return index === term.length;
    })) points += 1;
    else return 0;
  }
  return points + (label === query ? 18 : label.startsWith(query) ? 10 : label.includes(query) ? 6 : 0);
}

function showMatch(element, title, query) {
  const source = searchable(title);
  const term = query.split(/\s+/).filter(Boolean).sort((a,b) => b.length - a.length).find(word => source.includes(word));
  if (!term || source.length !== title.length) { element.textContent = title; return; }
  const start = source.indexOf(term);
  const mark = document.createElement('mark');
  mark.textContent = title.slice(start,start + term.length);
  element.append(title.slice(0,start),mark,title.slice(start + term.length));
}

function commandPalette() {
  const dialog = document.querySelector('#command-palette');
  const input = dialog.querySelector('input');
  const list = dialog.querySelector('ul');
  const status = dialog.querySelector('[data-command-status]');
  const clear = dialog.querySelector('[data-search-clear]');
  const activate = configureDialog(dialog);
  let entries = [];
  let shown = [];
  let selected = -1;
  let generation = 0;
  let loading = false;

  function highlight(index, scroll = true) {
    selected = index;
    [...list.children].forEach((option, i) => option.setAttribute('aria-selected', String(i === index)));
    if (list.children[index]) {
      input.setAttribute('aria-activedescendant', list.children[index].id);
      if (scroll) list.children[index].scrollIntoView({block:'nearest',behavior:'instant'});
    } else input.removeAttribute('aria-activedescendant');
  }

  function render() {
    clear.hidden = input.value.length === 0;
    if (loading || !dialog.open) return;
    const value = searchable(input.value.trim());
    const matches = entries.map((entry) => ({ entry, score: matchScore(entry,value) }))
      .filter((result) => result.score).sort((a,b) => b.score-a.score);
    shown = matches.slice(0,18).map((result) => result.entry);
    list.replaceChildren(...shown.map((entry,index) => {
      const row = document.createElement('li');
      row.id = `command-result-${index}`;
      row.setAttribute('role','option');
      const link = document.createElement('a');
      link.href = entry.href;
      link.tabIndex = -1;
      if (entry.external) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
      if (entry.download) link.download = '';
      const label = document.createElement('strong');
      const category = document.createElement('span');
      showMatch(label,entry.title,value);
      category.textContent = entry.category;
      link.append(label,category);
      row.append(link);
      return row;
    }));
    list.scrollTop = 0;
    highlight(shown.length ? 0 : -1,false);
    status.textContent = matches.length ? `${matches.length} results. Arrow keys to select, Enter to open.` : 'No results. Try a project name or technology.';
  }

  function reset() {
    entries = [];
    shown = [];
    list.replaceChildren();
    highlight(-1,false);
  }

  async function open(source) {
    if (document.querySelector('dialog[open]')) return;
    const request = ++generation;
    loading = true;
    reset();
    input.value = '';
    clear.hidden = true;
    status.textContent = 'Loading portfolio search…';
    activate(source);
    input.focus();
    try {
      const data = await loadCatalog();
      if (request !== generation || !dialog.open) return;
      entries = menuResults(data);
      loading = false;
      render();
    } catch {
      if (request !== generation || !dialog.open) return;
      loading = false;
      status.textContent = 'Search is unavailable. Use the site navigation.';
    }
  }

  document.querySelectorAll('[data-open-command]').forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', () => open(button));
  });
  document.addEventListener('keydown', (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
    event.preventDefault();
    if (dialog.open) dialog.close();
    else open(document.activeElement);
  });
  input.addEventListener('input', render);
  clear.addEventListener('click', () => { input.value = ''; render(); input.focus(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    generation += 1;
    loading = false;
    reset();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!loading) list.children[selected]?.querySelector('a').click();
    } else if (shown.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      highlight((selected + (event.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length);
    }
  });
  list.addEventListener('click', (event) => {
    if (event.target.closest('a')) dialog.close();
  });
  return open;
}

function terminal() {
  const dialog = document.querySelector('#portfolio-terminal');
  const output = dialog.querySelector('[data-terminal-output]');
  const input = dialog.querySelector('input');
  const form = dialog.querySelector('form[data-terminal-form]');
  const open = configureDialog(dialog);
  const history = [];
  let cursor = 0;
  let inputDraft = '';
  let busy = false;
  const commands = ['help','about','education','skills','projects','certifications','resume','contact','whoami','theme dark','theme light','theme system','clear'];

  function append(lines, type = '') {
    for (const text of lines) {
      const line = document.createElement('p');
      line.textContent = text;
      if (type) line.className = type;
      output.append(line);
    }
    while (output.childElementCount > 250) output.firstElementChild.remove();
    output.scrollTop = output.scrollHeight;
  }

  function openTerminal(button) {
    if (document.querySelector('dialog[open]')) return;
    if (!output.hasChildNodes()) append(['Helbert Ilado — Portfolio Terminal','Welcome to my Computer Engineering portfolio.','Type "help" to explore available commands.']);
    open(button);
    input.focus();
    showMotion(output,[{opacity:.55},{opacity:1}]);
  }

  function appendContact(data) {
    for (const channel of data.channels) {
      const row = document.createElement('p');
      const link = document.createElement('a');
      link.className = 'text-link';
      link.href = channel.href;
      link.textContent = channel.name;
      if (channel.external) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
      row.append(link);
      output.append(row);
    }
    output.scrollTop = output.scrollHeight;
  }

  async function run(command) {
    const cleaned = command.trim();
    if (!cleaned || busy) return;
    const normalized = cleaned.toLowerCase().replace(/\s+/g, ' ');
    history.push(cleaned);
    if (history.length > 60) history.shift();
    cursor = history.length;
    inputDraft = '';
    input.value = '';
    if (normalized === 'clear') { output.replaceChildren(); return; }
    append([`› ${cleaned}`], 'terminal-echo');
    if (normalized === 'help') {
      append([commands.slice(0,6).join(' · '),commands.slice(6).join(' · ')]);
      return;
    }
    if (['theme dark','theme light','theme system'].includes(normalized)) {
      const theme = normalized.split(' ')[1];
      document.dispatchEvent(new CustomEvent('portfolio-theme',{detail:theme}));
      append([theme === 'system' ? 'Theme follows your system preference.' : `${theme === 'dark' ? 'Dark' : 'Light'} theme enabled.`]);
      return;
    }
    if (normalized === 'resume') {
      location.href = hrefFor('resume/index.html');
      return;
    }
    if (!['about','education','skills','projects','certifications','contact','whoami'].includes(normalized)) {
      append(['Unknown command. Type help to see available commands.']);
      return;
    }
    busy = true;
    try {
      const data = await loadCatalog();
      const profile = data.profile;
      const lines = {
        about: [profile.about, profile.portfolioSummary],
        education: profile.education.map(([years,school,program,award]) => `${years} · ${school} · ${program} · ${award}`),
        skills: [...profile.skills.map(([name,,skills]) => `${name} — ${skills.join(', ')}`),`Languages — ${profile.languages.join(', ')}`],
        projects: data.projects.map(({title,category,team}) => `${title} · ${category}${team ? ' · Group project' : ''}`),
        certifications: data.certificates.map(({title,provider}) => `${title} · ${provider}`),
        whoami: [`${profile.name} · ${profile.role}`]
      };
      if (normalized === 'contact') appendContact(data);
      else append(lines[normalized]);
    } catch {
      append(['Portfolio data could not be loaded. Try again or use the main navigation.']);
    } finally { busy = false; }
  }

  document.querySelectorAll('[data-open-terminal]').forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', () => openTerminal(button));
  });
  form.addEventListener('submit', (event) => { event.preventDefault(); run(input.value); });
  dialog.querySelectorAll('[data-terminal-command]').forEach((button) => {
    button.addEventListener('click', () => { run(button.dataset.terminalCommand); input.focus(); });
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Tab' && !event.shiftKey && input.value.trim()) {
      const term = input.value.trim().toLowerCase();
      const candidates = commands.filter(command=>command.startsWith(term));
      if (candidates.length === 1 && candidates[0] !== input.value) {
        event.preventDefault();
        input.value = candidates[0];
      }
      return;
    }
    if (!history.length || !['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (cursor === history.length) inputDraft = input.value;
    cursor = Math.max(0,Math.min(history.length,cursor + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = history[cursor] ?? inputDraft;
  });
  return openTerminal;
}

export function initCommands() {
  if (!document.querySelector('dialog')?.showModal) return;
  const open = { search: commandPalette(), terminal: terminal() };
  document.addEventListener('portfolio-open-tool',(event) => open[event.detail.name]?.(event.detail.opener));
}
