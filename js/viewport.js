export const mobileQuery = '(max-width: 57rem), (max-width: 64rem) and (pointer: coarse)';
export const mobileViewport = typeof matchMedia === 'function' ? matchMedia(mobileQuery) : null;

export function listenForSwipe(element, onSwipe, enabled = () => true) {
  let start;
  let suppressClick = false;

  element.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary || !enabled()) {
      start = null;
      return;
    }
    suppressClick = false;
    if (event.clientX < 18 || event.clientX > window.innerWidth - 18) return;
    start = { id:event.pointerId, x:event.clientX, y:event.clientY };
  }, {passive:true});
  element.addEventListener('pointercancel', () => { start = null; });
  element.addEventListener('pointerup', (event) => {
    if (!start || start.id !== event.pointerId) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    start = null;
    if (Math.abs(x) < 48 || Math.abs(x) < Math.abs(y) * 1.5) return;
    suppressClick = true;
    onSwipe(x < 0 ? 1 : -1);
  });
  element.addEventListener('click', (event) => {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
}
