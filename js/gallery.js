import { listenForSwipe, mobileViewport } from './viewport.js';

export function setupPreviews() {
  const dialog = document.querySelector('#media-preview');
  if (!dialog?.showModal) return;

  const title = dialog.querySelector('#preview-title');
  const body = dialog.querySelector('[data-preview-body]');
  const controls = dialog.querySelector('[data-preview-nav]');
  const count = dialog.querySelector('[data-preview-count]');
  const original = dialog.querySelector('[data-preview-open]');
  const zoom = dialog.querySelector('[data-preview-zoom]');
  const download = dialog.querySelector('[data-preview-download]');
  let entries = [];
  let activeIndex = 0;
  let opener;

  function setZoom(active) {
    body.toggleAttribute('data-zoomed', active);
    zoom.setAttribute('aria-pressed',String(active));
    zoom.textContent = active ? 'Reset zoom' : 'Zoom image';
  }

  function render() {
    const active = entries[activeIndex];
    const name = active.dataset.title;
    const isImage = active.dataset.preview === 'image';
    const mobilePdf = mobileViewport.matches && !isImage;
    dialog.toggleAttribute('data-image-preview',isImage);
    dialog.toggleAttribute('data-mobile-pdf', mobilePdf);
    download.hidden = !mobilePdf;
    if (mobilePdf) download.href = active.href;
    zoom.hidden = !isImage;
    setZoom(false);
    title.textContent = name;
    original.href = active.href;
    original.textContent = isImage ? 'Open full image' : mobilePdf ? 'Open PDF' : 'Open PDF directly';
    controls.hidden = entries.length < 2;
    count.textContent = entries.length > 1 ? `Image ${activeIndex + 1} of ${entries.length}` : '';

    const media = document.createElement(isImage || active.dataset.previewPoster && mobilePdf ? 'img' : mobilePdf ? 'p' : 'iframe');
    if (media.tagName === 'IMG') {
      media.src = mobilePdf ? active.dataset.previewPoster : active.href;
      media.alt = isImage ? active.dataset.alt : name;
    } else if (mobilePdf) media.textContent = 'Open the PDF in your browser or download a copy to read it at full size.';
    else { media.src = active.href; media.title = name; }
    body.replaceChildren(media);
  }

  document.addEventListener('click', (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || dialog.open) return;
    const link = event.target.closest('a[data-preview]');
    if (!link) return;

    opener = link;
    const gallery = link.closest('[data-gallery]');
    entries = gallery ? Array.from(gallery.querySelectorAll('a[data-preview]')) : [link];
    activeIndex = entries.indexOf(link);
    render();
    dialog.showModal();
    event.preventDefault();
  });

  function move(direction) {
    if (entries.length < 2) return;
    activeIndex = (activeIndex + direction + entries.length) % entries.length;
    render();
  }

  dialog.querySelector('[data-preview-prev]').addEventListener('click', () => move(-1));
  dialog.querySelector('[data-preview-next]').addEventListener('click', () => move(1));
  zoom.addEventListener('click', () => setZoom(!body.hasAttribute('data-zoomed')));
  listenForSwipe(body, move, () => entries.length > 1 && !body.hasAttribute('data-zoomed'));
  dialog.addEventListener('keydown', (event) => {
    if (entries.length > 1 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    body.replaceChildren();
    opener?.focus();
  });
  mobileViewport.addEventListener('change',() => { if(dialog.open) render(); });
}
