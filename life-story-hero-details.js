(function () {
  'use strict';
  if (typeof HTMLDialogElement === 'undefined' || document.getElementById('heroDetailDialog')) return;

  const records = {
    'millett-hero': {
      title: 'Joseph Millett: A Sack of Flour',
      paragraphs: [
        'In 1852, Joseph Millett was still in his teens when he was called to serve a mission in Nova Scotia.'
      ],
      source: 'https://ca.churchofjesuschrist.org/joseph-millett-man-of-faith',
      sourceLabel: 'Church biography and portraits',
      study: '#millett-far-from-home',
      studyLabel: 'Continue Lesson'
    },
    'tanner-hero': {
      title: 'The hand he accepted',
      paragraphs: [
        "Jared Carter reported taking Tanner's hand and inviting him to walk in the name of Jesus Christ."
      ],
      source: 'https://www.churchofjesuschrist.org/study/manual/doctrine-and-covenants-student-manual-2017/chapter-29-doctrine-and-covenants-77-80?lang=eng',
      sourceLabel: "Jared Carter's account of John Tanner",
      study: '#tanner-healing-witness',
      studyLabel: 'Continue Lesson'
    },
    'miller-hero': {
      title: 'A testimony that reached Brigham Young',
      paragraphs: [
        'Eleazer Miller shared his witness of the Book of Mormon with Brigham Young.'
      ],
      source: 'https://www.churchofjesuschrist.org/study/manual/teaching-seminary-preservice-readings-religion-370-471-and-475/teaching-by-the-spirit-the-language-of-inspiration?lang=eng',
      sourceLabel: "Brigham Young recalls Eleazer Miller's testimony",
      study: '#miller-search-before-witness',
      studyLabel: 'Continue Lesson'
    },
    'panting-hero': {
      title: 'A mother and her children on the Willie trail',
      paragraphs: [
        'Elizabeth Crook Panting crossed the Atlantic and traveled west with the Willie handcart company in 1856 alongside her children Christopher and Jane.'
      ],
      source: 'https://history.churchofjesuschrist.org/chd/individual/elizabeth-crook-1827?lang=eng',
      sourceLabel: 'Elizabeth Crook | Church History Biographical Database',
      study: '#story-opening',
      studyLabel: 'Continue Lesson'
    },
    'moyle-hero': {
      title: 'A family on the road in 1856',
      paragraphs: [
        'Moyle traveled with the Ellsworth handcart company in 1856.'
      ],
      source: 'https://history.churchofjesuschrist.org/chd/organization/pioneer-company/edmund-ellsworth-company-1856?lang=eng',
      sourceLabel: 'Edmund Ellsworth handcart company, 1856',
      study: '#moyle-handcart-journey',
      studyLabel: 'Continue Lesson'
    }
  };

  const dialog = document.createElement('dialog');
  dialog.id = 'heroDetailDialog';
  dialog.className = 'fc-artwork-detail-dialog fc-hero-detail-dialog';
  dialog.setAttribute('aria-labelledby', 'heroDetailTitle');
  dialog.innerHTML = '<div class="fc-artwork-detail-shell"><button class="fc-artwork-detail-close" type="button" data-hero-close aria-label="Close artwork details"></button><div class="fc-artwork-detail-media"><img alt=""></div><div class="fc-artwork-detail-body"><p class="fc-eyebrow">Explore and study</p><h2 id="heroDetailTitle"></h2><div class="fc-artwork-detail-copy" tabindex="0" role="region" aria-label="Artwork reflection"></div><div class="fc-actions fc-artwork-detail-actions"><a class="fc-button fc-button--primary" data-hero-source-link target="_blank" rel="noopener noreferrer"></a><a class="fc-button" data-hero-study-link></a><a class="fc-button" data-hero-ask-link>Ask About This Artwork</a><a class="fc-button" data-full-image-viewer aria-haspopup="dialog">View Full-Size Image</a><button class="fc-button" type="button" data-hero-close>Close</button></div></div></div>';
  document.body.appendChild(dialog);

  const image = dialog.querySelector('img');
  const title = dialog.querySelector('h2');
  const copy = dialog.querySelector('.fc-artwork-detail-copy');
  const source = dialog.querySelector('[data-hero-source-link]');
  const study = dialog.querySelector('[data-hero-study-link]');
  const ask = dialog.querySelector('[data-hero-ask-link]');
  const fullImage = dialog.querySelector('[data-full-image-viewer]');
  let returnFocus = null;

  study.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hash = study.getAttribute('href') || '';
    const fragment = hash.startsWith('#') ? hash.slice(1) : '';
    const target = fragment ? document.getElementById(fragment) : null;
    if (target && dialog.open) {
      event.preventDefault();
      returnFocus = null;
      dialog.addEventListener('close', function () {
        requestAnimationFrame(function () {
          const heading = target.matches('h1,h2,h3,h4,h5,h6') ? target : (target.querySelector('h1,h2,h3,h4,h5,h6') || target);
          if (!heading.hasAttribute('tabindex')) {
            heading.setAttribute('tabindex', '-1');
            heading.addEventListener('blur', function () { heading.removeAttribute('tabindex'); }, { once: true });
          }
          heading.focus({ preventScroll: true });
          target.scrollIntoView({ block: 'start', behavior: 'instant' });
        });
      }, { once: true });
      dialog.close();
    }
  });

  function openDetail(trigger) {
    const key = trigger.dataset.heroRecord;
    const record = key && records[key];
    if (!record) return false;
    const imageSource = trigger.href;
    image.src = imageSource;
    image.alt = trigger.dataset.fullImageAlt || record.title;
    title.textContent = record.title;
    copy.replaceChildren();
    record.paragraphs.forEach(function (text) {
      const p = document.createElement('p');
      p.textContent = text;
      copy.appendChild(p);
    });
    source.href = record.source;
    source.textContent = record.sourceLabel;
    study.href = record.study;
    study.textContent = record.studyLabel;
    const askUrl = new URL(trigger.dataset.heroAsk || '../ask.html', window.location.href);
    askUrl.searchParams.set('art', record.title);
    if (!askUrl.searchParams.has('topic')) askUrl.searchParams.set('topic', document.title.split('|')[0].trim());
    if (!askUrl.searchParams.has('return')) askUrl.searchParams.set('return', window.location.pathname + '?hero=1');
    askUrl.hash = 'ask-question';
    ask.href = askUrl.href;
    fullImage.href = imageSource;
    fullImage.dataset.fullImageAlt = image.alt;
    fullImage.dataset.fullImageTitle = record.title;
    fullImage.dataset.fullImageVersions = '[]';
    // Keep the original gallery trigger unchanged; offer both approved hero artworks.
    if (key === 'panting-hero') {
      const landscape = new URL('01-hero-desktop-wide.webp', imageSource).href;
      fullImage.href = landscape;
      fullImage.dataset.fullImageVersions = JSON.stringify([
        { src: landscape, label: 'Landscape hero (2172 × 724)' },
        { src: imageSource, label: 'Original artwork (1536 × 1024)' }
      ]);
    }
    returnFocus = trigger;
    document.body.classList.add('fc-dialog-open');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    copy.scrollTop = 0;
    dialog.querySelector('[data-hero-close]').focus({ preventScroll: true });
    return true;
  }

  // Only Elizabeth has a wide and a portrait composition verified to contain
  // the full family. Select by the real painted box after the shared fit pass.
  const pantingHero = document.querySelector('a[data-hero-record="panting-hero"]');
  if (pantingHero) {
    const chooseComposition = function () {
      const box = pantingHero.getBoundingClientRect();
      if (box.height > 0) pantingHero.toggleAttribute('data-fc-wide-composition', box.width / box.height >= 1.12);
    };
    chooseComposition();
    if ('ResizeObserver' in window) new ResizeObserver(chooseComposition).observe(pantingHero);
    else window.addEventListener('resize', chooseComposition);
  }

  document.querySelectorAll('a[data-hero-viewer]').forEach(function (trigger) {
    trigger.addEventListener('click', function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (openDetail(trigger)) event.preventDefault();
    });
  });
  dialog.querySelectorAll('[data-hero-close]').forEach(function (button) {
    button.addEventListener('click', function () { dialog.close(); });
  });
  dialog.addEventListener('click', function (event) { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', function () {
    if (!document.querySelector('dialog.fc-artwork-detail-dialog[open], dialog.fc-missionary-detail-dialog[open]')) {
      document.body.classList.remove('fc-dialog-open');
    }
    image.removeAttribute('src');
    if (returnFocus) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  });
  if (new URLSearchParams(window.location.search).get('hero') === '1') {
    const trigger = document.querySelector('a[data-hero-viewer]');
    if (trigger) openDetail(trigger);
  }
}());
