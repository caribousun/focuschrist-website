/* One complete evidence study; the chapter menu and all original source bookmarks remain. */
(function () {
  'use strict';
  const root = document.getElementById('portrait-research');
  if (!root || !document.body.classList.contains('fc-portrait-research-page')) return;
  const sections = Array.from(root.querySelectorAll('.research-part'));
  const chapterCards = Array.from(root.querySelectorAll('.research-chapters > a'));
  const picker = root.querySelector('.research-jump');
  if (!picker) return;
  let groups;
  try { groups = chapterCards.map(card => JSON.parse(card.dataset.researchSections)); }
  catch (_) { return; }
  const sectionNumbers = sections.map(section => Number(section.id.replace('portrait-section-','')));
  const sequence = groups.flat();
  if (!groups.length || groups.some(group => !Array.isArray(group) || !group.length || group.some(n => !Number.isInteger(n))) ||
      sequence.length !== sectionNumbers.length || new Set(sequence).size !== sequence.length ||
      sequence.some((number,index) => number !== sectionNumbers[index]) ||
      chapterCards.some((card,index) => card.getAttribute('href') !== '#portrait-section-'+groups[index][0] || !card.querySelector('strong')?.textContent.trim())) return;
  root.dataset.readingMode = 'all'; // Legacy ?view=all links remain valid; every URL now reads in full.
  sections.forEach(section => { section.hidden = false; });
  root.querySelectorAll('details.research-source-index').forEach(index => { index.open = true; });
  function targetFromHash() {
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); }
    catch (_) { return null; }
  }
  function groupOf(node) {
    const section = node && (node.matches('.research-part') ? node : node.closest('.research-part'));
    return section ? groups.findIndex(group => group.includes(Number(section.id.replace('portrait-section-','')))) : -1;
  }
  function revealDetails(node) {
    for (let parent=node; parent && parent!==root; parent=parent.parentElement) {
      if (parent.tagName==='DETAILS') parent.open=true;
    }
  }
  function render(scrollToTarget) {
    const target=targetFromHash();
    const active=groupOf(target);
    chapterCards.forEach((link,index) => {
      if(index===active) link.setAttribute('aria-current','step'); else link.removeAttribute('aria-current');
    });
    if(target && root.contains(target)) {
      revealDetails(target);
      if(scrollToTarget) requestAnimationFrame(() => {if(targetFromHash()===target)target.scrollIntoView({block:'start',behavior:'instant'});});
    }
  }
  function updateReadingOffset() {
    const header=document.querySelector('.nav');
    const headerBox=header ? header.getBoundingClientRect() : null;
    const h=headerBox ? Math.max(0,Math.min(headerBox.height,headerBox.bottom)) : 0;
    root.style.setProperty('--research-sticky-top',Math.ceil(h)+'px');
    root.style.setProperty('--fc-anchor-offset',Math.ceil(h+16)+'px');
  }
  function goto(target) {
    const url=new URL(location.href);url.hash=target.id;
    if(url.href!==location.href)history.pushState(null,'',url);
    render(true);
    if(target.matches('section,.research-reading-block,.research-source')) {
      target.setAttribute('tabindex','-1');target.focus({preventScroll:true});
    }
  }
  root.addEventListener('click',event => {
    const link=event.target.closest('a[href^="#"]');
    if(!link || event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    const target=document.getElementById(link.getAttribute('href').slice(1));
    if(!target || !root.contains(target))return;
    event.preventDefault();
    if(picker.contains(link))picker.open=false;
    goto(target);
  });
  document.addEventListener('click',event => {
    const link=event.target.closest('#topicArtworkDetailDialog a[href]');
    if(!link || event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    const url=new URL(link.href,location.href);
    if(url.origin!==location.origin || url.pathname!==location.pathname || !url.hash)return;
    let target;try{target=document.getElementById(decodeURIComponent(url.hash.slice(1)));}catch(_){return;}
    if(!target || !root.contains(target))return;
    event.preventDefault();
    const close=document.querySelector('#topicArtworkDetailDialog [data-topic-art-close]');if(close)close.click();
    goto(target);target.setAttribute('tabindex','-1');target.focus({preventScroll:true});
  });
  window.addEventListener('popstate',() => render(true));
  window.addEventListener('hashchange',() => render(true));
  updateReadingOffset();render(Boolean(location.hash));
  if(typeof ResizeObserver!=='undefined') {const header=document.querySelector('.nav');if(header)new ResizeObserver(updateReadingOffset).observe(header);}
  window.addEventListener('resize',updateReadingOffset);
})();
