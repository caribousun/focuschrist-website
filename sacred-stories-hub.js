(() => {
  'use strict';
  const hub = document.querySelector('[data-sacred-hub]');
  if (!hub) return;
  const book = hub.querySelector('#sacred-canon'), theme = hub.querySelector('#sacred-theme');
  const controls = hub.querySelector('.fc-sacred-filters'), count = hub.querySelector('#sacred-count');
  const cards = [...hub.querySelectorAll('.fc-sacred-card[data-canon]')];
  function apply() {
    const url = new URL(location.href);
    const selected = (url.searchParams.get('gallery-art') || url.searchParams.get('gallery-position') || '').replace(/^source-/, '');
    let shown = 0;
    for (const card of cards) {
      card.hidden = card.id !== selected && Boolean((book.value && card.dataset.canon !== book.value) || (theme.value && card.dataset.theme !== theme.value));
      if (!card.hidden) shown++;
    }
    count.textContent = shown === 1 ? '1 painting' : shown ? shown + ' paintings' : 'No paintings match these filters.';
  }
  function restore() {
    const url = new URL(location.href);
    book.value = url.searchParams.get('book') || ''; theme.value = url.searchParams.get('theme') || '';
    if (book.selectedIndex < 0) book.selectedIndex = 0;
    if (theme.selectedIndex < 0) theme.selectedIndex = 0;
    apply();
  }
  function changed() {
    const url = new URL(location.href);
    for (const [name, value] of [['book',book.value], ['theme',theme.value]]) {
      if (value) url.searchParams.set(name,value); else url.searchParams.delete(name);
    }
    url.searchParams.delete('gallery-art'); url.searchParams.delete('gallery-position');
    if (/^#(?:sacred|story)-[a-z]+-\d+$/.test(url.hash)) url.hash='';
    history.replaceState(history.state,'',url);
    apply();
  }
  for (const select of [book,theme]) select.addEventListener('change',changed);
  hub.querySelector('#sacred-reset').addEventListener('click',()=>{book.value='';theme.value='';changed();book.focus();});
  window.addEventListener('popstate', restore);
  restore();controls.hidden=false;
})();
