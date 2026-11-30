(() => {
  'use strict';
  const trigger = document.querySelector('[data-artwork-detail="dc-nephi-hero"]');
  const record = document.querySelector('[data-artwork-detail-content="dc-nephi-hero"]');
  const panel = document.getElementById('artworkDetailDialog');
  if (!trigger || !record || !panel) return;
  const full = document.getElementById('artworkDetailFullImage');
  const lesson = document.getElementById('artworkDetailStudy');
  trigger.addEventListener('click', () => {
    const active = trigger.querySelector('img')?.currentSrc || trigger.href;
    record.dataset.detailImage = active;
    record.dataset.detailFull = active;
    full.dataset.fullImageVersions = trigger.dataset.fullImageVersions;
    full.dataset.fullImageAlt = trigger.dataset.fullImageAlt;
    full.dataset.fullImageTitle = trigger.dataset.fullImageTitle;
  }, { capture: true });
  lesson.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return;
    const target = document.getElementById('nephi');
    if (!target) return;
    event.preventDefault();
    panel.addEventListener('close', () => requestAnimationFrame(() => {
      target.tabIndex = -1;
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    }), { once: true });
    panel.close();
  });
})();
