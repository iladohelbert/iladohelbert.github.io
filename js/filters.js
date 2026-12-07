import { allowsMotion, showMotion } from './motion.js';

export function setupFilters() {
  for (const region of document.querySelectorAll('[data-filter-region]')) {
    const controls = region.querySelector('[data-filter-controls]');
    const status = region.querySelector('[data-filter-status]');
    const search = region.querySelector('[data-filter-search]');
    const input = search?.querySelector('input');
    const buttons = Array.from(controls.querySelectorAll('button[data-filter]'));
    const items = Array.from(region.querySelectorAll('[data-filter-item]'), (item) => ({
      item,
      count: item.querySelectorAll('[data-entry]').length || 1,
      text: item.textContent.toLowerCase()
    }));
    const name = region.dataset.itemName;

    let category = 'all';
    let initialized = false;
    function apply() {
      const terms = input?.value.trim().toLowerCase().split(/\s+/).filter(Boolean) ?? [];
      const animate = initialized && name === 'project' && allowsMotion();
      const origin = animate ? new Map(items.filter(({item}) => !item.hidden).map(({item}) => [item,item.getBoundingClientRect()])) : null;
      let shown = 0;
      for (const { item, count, text } of items) {
        const matches = category === 'all' || item.dataset.filterItem === category;
        const visible = matches && terms.every(term => text.includes(term));
        item.hidden = !visible;
        if (visible) shown += count;
      }
      for (const button of buttons) {
        button.setAttribute('aria-pressed', String(button.dataset.filter === category));
      }
      status.textContent = `${shown} ${shown === 1 ? name : name + 's'} shown`;
      if (animate) {
        for (const {item} of items) {
          if (item.hidden) continue;
          const before = origin.get(item);
          const after = item.getBoundingClientRect();
          const travel = before ? `${before.left - after.left}px ${before.top - after.top}px` : '0 12px';
          showMotion(item,[{translate:travel,opacity:before ? 1 : .45},{translate:'0 0',opacity:1}],{duration:420});
        }
      }
      initialized = true;
      region.dispatchEvent(new Event('portfolio-filter'));
    }

    controls.hidden = false;
    status.hidden = false;
    if (search) search.hidden = false;
    apply();
    input?.addEventListener('input',apply);
    controls.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-filter]');
      if (!button || button.dataset.filter === category) return;
      category = button.dataset.filter;
      apply();
    });
  }
}
