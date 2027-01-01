/* Shared first-screen invitation. Required text stays in normal document flow. */
(() => {
  // Prepared openings already contain their accessible Continue link. Use the same
  // measured-fit principle without recreating links or moving meaningful copy.
  function fitPreparedOpening(opening, hero) {
    const cue = opening.querySelector(':scope > .fc-unified-continue');
    const copy = opening.querySelector('.fc-container--standard');
    const title = opening.querySelector('h1');
    const lead = opening.querySelector('.fc-page-intro-copy');
    if (!cue || !copy || !title || !lead) return;
    const body = document.body;
    const root = document.documentElement;
    const visual = window.visualViewport;
    let queued = false;
    const openingProps = ['min-height', 'gap', 'padding-top', 'padding-bottom'];
    function reset() {
      openingProps.forEach(name => opening.style.removeProperty(name));
      copy.style.removeProperty('gap');
      title.style.removeProperty('font-size');
      lead.style.removeProperty('font-size');
      body.style.removeProperty('--fc-prepared-hero-height');
    }
    function measure() {
      queued = false;
      reset();
      // Do not reduce type while a reader is deliberately magnifying the page.
      if (visual && visual.scale > 1.05) return;
      const viewport = Math.floor(Math.min(window.innerHeight, visual ? visual.height : window.innerHeight));
      const top = () => opening.getBoundingClientRect().top + window.scrollY;
      const bottom = () => cue.getBoundingClientRect().bottom + window.scrollY;
      const target = viewport - 14;
      if (bottom() <= target + 1) return;
      function fitHeight() {
        opening.style.setProperty('min-height', Math.max(0, viewport - top()) + 'px', 'important');
      }
      fitHeight();
      if (bottom() <= target + 1) return;
      // Keep the approved hero and the readable introduction first; remove only
      // surplus spacing, then make a measured, bounded typography adjustment.
      opening.style.setProperty('gap', '4px', 'important');
      opening.style.setProperty('padding-top', '6px', 'important');
      opening.style.setProperty('padding-bottom', '14px', 'important');
      copy.style.setProperty('gap', '4px', 'important');
      const rem = parseFloat(getComputedStyle(root).fontSize) || 16;
      const sizes = [{el: title, min: 1.5 * rem}, {el: lead, min: .9 * rem}];
      for (const slot of sizes) {
        if (bottom() <= target + 1) break;
        const size = parseFloat(getComputedStyle(slot.el).fontSize);
        for (let next = Math.floor(size - 1); next >= slot.min && bottom() > target + 1; next--) {
          slot.el.style.setProperty('font-size', next + 'px', 'important');
        }
      }
      // A particularly short viewport may need the shared hero height to give
      // back only the measured deficit. Never replace the image with contain
      // or hide copy. At accessibility extremes the page remains scrollable.
      if (bottom() > target + 1) {
        const current = hero.getBoundingClientRect().height;
        const next = Math.max(180, Math.floor(current - (bottom() - target)));
        if (next < current) {
          body.style.setProperty('--fc-prepared-hero-height', next + 'px', 'important');
          fitHeight();
        }
      }
    }
    const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(measure); } };
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    if (visual) visual.addEventListener('resize', schedule);
    if (document.fonts) document.fonts.ready.then(schedule);
    measure();
  }
  function init() {
    const hero = document.querySelector('.fc-visual-hero,[data-covenant-hero-slot],.cfm-desktop-picture,.gc-intro-visual');
    if (!hero) return;
    const opening = document.querySelector('.fc-life-opening,.jj-opening,.fc-topic-opening .fc-page-intro,.fc-page-intro,.cfm-hero__copy,.gc-page-opening > div,.joseph-bridge-intro,.research-opening');
    if (!opening) return;
    if (opening.hasAttribute('data-unified-opening') && !opening.hasAttribute('data-fc-authored-retention-opening')) {
      if (opening.hasAttribute('data-fc-fit-prepared')) fitPreparedOpening(opening, hero);
      return;
    }
    opening.setAttribute('data-unified-opening', '');
    const briefDescriptions = {
      '/answers/stand-forever.html': 'Study foundational questions, honest inquiry, and revelation.',
      '/answers/settle-this-in-your-hearts.html': 'Deepen your faith in Jesus Christ through daily discipleship.'
    };
    const brief = briefDescriptions[location.pathname];
    if (brief && !opening.querySelector('.fc-page-intro-copy,.fc-topic-subtitle')) {
      const title = opening.querySelector('h1');
      if (title) {
        const description = document.createElement('p');
        description.className = 'fc-page-intro-copy';
        description.textContent = brief;
        title.after(description);
      }
    }
    const authoredCue = opening.querySelector('.timeline-opening-continue,.fc-unified-continue[data-fc-authored-cue]');
    const cue = authoredCue || document.createElement('a');
    if (!authoredCue) {
      cue.className = 'fc-unified-continue';
      cue.innerHTML = 'Continue <span aria-hidden="true">\u2193</span>';
    }
    const scope = opening.closest('.cfm-hero,.gc-page-opening') || opening;
    if (scope !== opening) scope.setAttribute('data-unified-shell', '');
    const previous = [...scope.querySelectorAll('.fc-scroll-cue,.fc-mobile-scroll-cue,.fc-art-continue,.fc-covenant-continue')].filter(el => el !== authoredCue);
    previous.forEach(el => el.setAttribute('data-unified-old-cue', ''));
    const extras = [...opening.querySelectorAll('.fc-actions,.cfm-actions,.fc-conference-actions,.fc-life-directory,.fc-page-intro-scripture,.fc-conference-lead,.gc-stats,.fc-father-opening-guide')];
    const copyContainer = opening.querySelector('.fc-container--standard');
    if (copyContainer) {
      if (copyContainer.querySelector('.fc-page-intro-copy')) extras.push(...copyContainer.querySelectorAll('.fc-topic-subtitle'));
      extras.push(...[...copyContainer.children].filter(el => el.tagName === 'P' && !el.className));
    }
    const authoredNext = (opening.closest('.fc-topic-opening,.cfm-hero,.gc-page-opening') || opening).nextElementSibling;
    let continuation = authoredNext && authoredNext.matches('[data-fc-authored-retention]') ? authoredNext : null;
    const hasVisibleRetained = () => continuation && (continuation.hasAttribute('data-fc-authored-retention') ? [...continuation.children].some(el => !el.hidden && getComputedStyle(el).display !== 'none') : continuation.children.length > 0);
    const origins = new WeakMap();
    const retain = el => {
      if (!origins.has(el)) { const marker = document.createComment("Original introduction position"); el.before(marker); origins.set(el, marker); }
      if (!continuation) {
        continuation = document.createElement('section');
        continuation.className = 'fc-unified-opening-continuation';
        continuation.id = 'fc-opening-retained';
        continuation.setAttribute('aria-label', 'Continue the introduction');
        (opening.closest('.fc-topic-opening,.cfm-hero,.gc-page-opening') || opening).after(continuation);
      }
      continuation.append(el);
      [...continuation.children].sort((a,b) => (origins.get(a) || a).compareDocumentPosition(origins.get(b) || b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1).forEach(node => continuation.append(node));
    };
    extras.forEach(retain);
    opening.append(cue);
    const mobile = matchMedia('(max-width:700px)');
    function destination() {
      const old = previous.find(el => mobile.matches ? el.matches('.fc-mobile-scroll-cue') : !el.matches('.fc-mobile-scroll-cue')) || previous[0];
      const josephStarts = {'/joseph-smith-likeness.html':'#joseph-study-entrance','/joseph-smith-portrait-research.html':'#portrait-section-1','/history/lives-of-faith-and-service.html':'#life-stories'};
      const portraitNotes = Object.prototype.hasOwnProperty.call(josephStarts, location.pathname) && mobile.matches && document.querySelector('.fc-mobile-opening-notes:not([hidden])');
      const explicitStart = portraitNotes && portraitNotes.id ? '#' + portraitNotes.id : josephStarts[location.pathname];
      let href = explicitStart && document.getElementById(explicitStart.slice(1)) ? explicitStart : old && old.getAttribute('href');
      if (!href) {
        const action = opening.querySelector('a[href^="#"]:not(.fc-unified-continue)');
        href = action && action.getAttribute('href');
      }
      if (!href) {
        let next = opening.nextElementSibling || opening.parentElement.nextElementSibling;
        while (next && next.matches('script,style,link')) next = next.nextElementSibling;
        if (next) { if (!next.id) next.id = 'fc-opening-study'; href = '#' + next.id; }
      }
      if (hasVisibleRetained()) {
        const target = href && document.getElementById(href.slice(1));
        const existingComesFirst = target && (target.contains(continuation) || (target.compareDocumentPosition(continuation) & Node.DOCUMENT_POSITION_FOLLOWING));
        if (!existingComesFirst) href = '#' + continuation.id;
      }
      if (href) cue.setAttribute('href', href);
    }
    const optional = opening.matches('.jj-opening') ? [] : [...opening.querySelectorAll('.fc-page-intro-copy,.fc-opening-explanation,.joseph-bridge-intro > p:last-of-type,.research-opening > p:last-of-type')].filter(el => !el.hasAttribute('data-fc-authored-responsive-copy')).map(el => { const marker = document.createComment('Retained opening description'); el.before(marker); return {el,marker}; });
    let queued = false;
    function measure() {
      queued = false;
      optional.forEach(({el,marker}) => marker.after(el));
      opening.style.setProperty('--unified-opening-border', getComputedStyle(opening).borderBottomWidth);
      const refreshOpeningTop = () => {
        const value = `${opening.getBoundingClientRect().top + scrollY}px`;
        if (opening.style.getPropertyValue('--unified-opening-top') !== value) opening.style.setProperty('--unified-opening-top', value);
      };
      // Use the natural layout everywhere it fits. Only a shared image-first
      // hero may give back space on a short desktop; bespoke layouts keep
      // their own formatting and optional text always remains accessible.
      const isSimpleHero = !mobile.matches && hero.matches('.fc-visual-hero,.cfm-desktop-picture')
          && !opening.contains(hero) && !document.body.classList.contains('fc-gallery-format');
      if (hero.hasAttribute('data-fc-fit-hero')) {
        hero.removeAttribute('data-fc-fit-hero');
        hero.style.removeProperty('--fc-fit-hero-height');
      }
      refreshOpeningTop();
      for (const {el} of optional) {
        if (cue.getBoundingClientRect().bottom + scrollY > innerHeight - 20 + 1) retain(el);
      }
      if (isSimpleHero) {
        const actualBottom = cue.getBoundingClientRect().bottom + scrollY;
        if (actualBottom > innerHeight + 1) {
          const over = Math.ceil(actualBottom - innerHeight + 20);
          const originalHeroHeight = hero.getBoundingClientRect().height;
          const height = Math.max(140, Math.floor(originalHeroHeight - over));
          if (height < originalHeroHeight) {
            hero.style.setProperty('--fc-fit-hero-height', height + 'px');
            hero.setAttribute('data-fc-fit-hero', '');
            refreshOpeningTop();
          }
        }
      }
      if (continuation) continuation.hidden = !hasVisibleRetained();
      destination();
    }
    const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(measure); } };
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    mobile.addEventListener('change', schedule);
    if (document.fonts) document.fonts.ready.then(schedule);
    if (window.ResizeObserver) {
      const observer = new ResizeObserver(schedule);
      document.querySelectorAll('.nav,.fc-visual-hero,[data-covenant-hero-slot]').forEach(el => { if (!opening.contains(el)) observer.observe(el); });
    }
    measure();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* Begin owner-selected arrowless Continue label — 2026-10-16. */
(() => {
  function initArrowlessContinue() {
    const cues = [...document.querySelectorAll('.fc-unified-continue,.fc-scroll-cue,.fc-mobile-scroll-cue,.fc-art-continue,.fc-covenant-continue')];
    const labels = [];
    for (const cue of cues) {
      const arrows = [...cue.querySelectorAll('[aria-hidden="true"]')];
      if (!arrows.length) continue;
      // Retain the decorative footprint so intrinsic capsule geometry is unchanged.
      arrows.forEach(arrow => arrow.style.setProperty('visibility', 'hidden', 'important'));
      let label = [...cue.children].find(child => !child.matches('[aria-hidden="true"]'));
      if (!label) {
        const text = [...cue.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
        if (!text) continue;
        label = document.createElement('span');
        // Anonymous flex text used the capsule font, not decorative-span rules.
        label.style.setProperty('font', 'inherit', 'important');
        label.style.setProperty('letter-spacing', 'inherit', 'important');
        text.before(label);
        label.append(text);
      }
      labels.push({cue, label});
    }
    let queued = false;
    function centerLabels() {
      queued = false;
      for (const {cue, label} of labels) {
        label.style.setProperty('translate', '0px');
        const capsule = cue.getBoundingClientRect();
        if (!capsule.width || !capsule.height) continue;
        const text = label.getBoundingClientRect();
        const delta = capsule.x + capsule.width / 2 - text.x - text.width / 2;
        label.style.setProperty('translate', `${delta}px`);
      }
    }
    function schedule() {
      if (!queued) { queued = true; requestAnimationFrame(centerLabels); }
    }
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    if (document.fonts) document.fonts.ready.then(schedule);
    if (window.ResizeObserver) {
      const observer = new ResizeObserver(schedule);
      labels.forEach(({cue}) => observer.observe(cue));
    }
    centerLabels();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initArrowlessContinue);
  else initArrowlessContinue();
})();
/* End owner-selected arrowless Continue label. */
