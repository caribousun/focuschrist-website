(function () {
  'use strict';
  function init() {
    const start = document.querySelector('.fc-topic-opening .fc-unified-continue');
    if (start) {
      const hash = start.getAttribute('href') || '';
      const id = hash.startsWith('#') ? hash.slice(1) : '';
      const destination = id ? document.getElementById(id) : document.querySelector('main > section[id]');
      start.addEventListener('click', function (e) {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !destination) return;
        e.preventDefault();
        if (id && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
        const focusEl = destination.querySelector('h2, h3') || destination;
        if (!focusEl.hasAttribute('tabindex')) {
          focusEl.tabIndex = -1;
          focusEl.addEventListener('blur', function () { focusEl.removeAttribute('tabindex'); }, { once: true });
        }
        focusEl.focus({ preventScroll: true });
        destination.scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
          block: 'start'
        });
      });
    }
    const backTop = document.querySelector('[data-focuschrist-back-to-top]');
    if (backTop) {
      backTop.addEventListener('click', function () {
        const top = document.querySelector('.nav[data-focuschrist-header="standard"]') || document.querySelector('main');
        if (top) {
          if (!top.hasAttribute('tabindex')) {
            top.tabIndex = -1;
            top.addEventListener('blur', function () { top.removeAttribute('tabindex'); }, { once: true });
          }
          top.focus({ preventScroll: true });
        }
        scrollTo({ top: 0, left: 0, behavior: 'instant' });
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
}());
