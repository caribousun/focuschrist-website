(() => {
  'use strict';
  if (location.pathname !== '/art-study/sacred-stories.html') return;
  const viewer = document.getElementById('topicArtworkDetailDialog');
  const reader = document.createElement('dialog');
  reader.className = 'fc-story-reader';
  reader.setAttribute('aria-labelledby','fc-story-reader-title');
  reader.innerHTML = '<div class="fc-story-reader__frame"><header class="fc-story-reader__head"><p data-reader-label></p><h2 id="fc-story-reader-title" tabindex="-1" autofocus></h2><button class="fc-story-reader__x" type="button" data-reader-close aria-label="Close story">×</button></header><div class="fc-story-reader__grid"><figure class="fc-story-reader__art"><img width="480" height="320" alt=""><figcaption aria-hidden="true"></figcaption></figure><article class="fc-story-reader__words" aria-label="Story text"><div data-reader-body></div><div class="fc-story-reader__actions" data-reader-actions></div></article></div><footer class="fc-story-reader__foot"><button type="button" class="fc-button" data-fc-pill-role="close" data-reader-close>Close</button></footer></div>';
  document.body.appendChild(reader);
  const heading = reader.querySelector('h2');
  const readingPage = reader.querySelector('.fc-story-reader__words');
  const desktopReader = window.matchMedia('(min-width: 721px)');
  const tallPhoneReader = window.matchMedia('(max-width:720px) and (min-height:740px) and (orientation:portrait)');
  function syncReadingFocus() {
    if (desktopReader.matches || tallPhoneReader.matches) {
      readingPage.setAttribute('tabindex','0');
      readingPage.setAttribute('role','region');
    } else {
      readingPage.removeAttribute('tabindex');
      readingPage.removeAttribute('role');
    }
  }
  desktopReader.addEventListener('change',syncReadingFocus);
  tallPhoneReader.addEventListener('change',syncReadingFocus);
  syncReadingFocus();
  let previous, dismissedId;
  reader.querySelectorAll('[data-reader-close]').forEach(b=>b.addEventListener('click',()=>reader.close()));
  reader.addEventListener('close', () => {
    if (previous?.isConnected) previous.focus({preventScroll:true});
    previous = null;
    dismissedId=reader.dataset.storyId;
    delete reader.dataset.storyId;
  });
  function applyRoles() {
    const panel = document.querySelector('#topicArtworkDetailDialog');
    if (!panel) return;
    const role = (sel,name) => { let e=panel.querySelector(sel); if(e && e.dataset.fcPillRole!==name)e.dataset.fcPillRole=name; };
    role('a[href*="#story-"]','progress');
    role('[data-topic-art-source]','reading');
    role('[data-full-image-viewer]','view');
    role('[data-topic-art-continue]','study');
    role('[data-gallery-original]','view');
    role('[data-artwork-detail-close]','close');
    const share=panel.querySelector('[data-gallery-share]');
    if (share) share.dataset.fcSacredUtility='';
  }
  const observer=new MutationObserver(applyRoles);
  observer.observe(viewer || document.body, {childList:true,subtree:true});
  applyRoles();
  const mood = label => /Hope and Healing/.test(label) ? 'healing' : /Revelation and Witness/.test(label) ? 'witness' : /Service and Community/.test(label) ? 'service' : /Journey and Endurance/.test(label) ? 'journey' : /Christ and Creation/.test(label) ? 'creation' : 'faith';
  function show(id, opener) {
    const source=document.getElementById(id), figure=document.getElementById(id.replace(/^story-/,'sacred-'));
    const article=source?.closest('article'), artwork=figure?.querySelector('img'), label=figure?.querySelector('.fc-sacred-label')?.textContent.trim();
    if(!article||!artwork||!label)return false;
    dismissedId=null;
    if(reader.open&&reader.dataset.storyId===id)return true;
    if(!reader.open)previous=opener;
    reader.dataset.storyId=id;
    reader.dataset.theme=mood(label);
    reader.querySelector('[data-reader-label]').textContent=label;
    heading.textContent=source.textContent;
    const img=reader.querySelector('img');
    img.src=artwork.getAttribute('src');img.alt=artwork.alt;
    reader.querySelector('figcaption').textContent=source.textContent;
    const words=reader.querySelector('[data-reader-body]');
    words.replaceChildren();
    const inline = article.querySelector(':scope > figure.fc-sacred-story-inline');
    const originalLink = article.querySelector(':scope > figure[data-story-art-original] > a[data-full-image-viewer]');
    const previousOriginalLink = img.closest('.fc-story-reader__original-link');
    if (originalLink) {
      const link = originalLink.cloneNode(false);
      link.className = 'fc-story-reader__original-link';
      link.removeAttribute('id');
      if (previousOriginalLink) previousOriginalLink.replaceWith(link);
      else img.replaceWith(link);
      link.append(img);
    } else if (previousOriginalLink) {
      previousOriginalLink.replaceWith(img);
    }
    if (inline) reader.dataset.inlineStory = '';
    else delete reader.dataset.inlineStory;
    for(const node of article.querySelectorAll(':scope > p:not(.fc-sacred-retelling-source), :scope > figure.fc-sacred-story-inline')){
      if (node.matches('p')) {
        const para=document.createElement('p');
        para.textContent=node.textContent;
        words.append(para);
      } else {
        const scene=node.cloneNode(true);
        scene.dataset.storyReaderFigure=node.id || node.dataset.storyArtOriginal || '';
        scene.removeAttribute('id');
        scene.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
        words.append(scene);
      }
    }
    const actions=reader.querySelector('[data-reader-actions]');
    actions.replaceChildren();
    for (const citation of article.querySelectorAll('[data-fc-pill-role="reading"], [data-sacred-story-full-link]')) {
      const link = citation.cloneNode(true);
      link.removeAttribute('id');
      if (actions.childNodes.length) actions.append(document.createTextNode(' '));
      actions.append(link);
    }
    if(!reader.open)reader.showModal();
    reader.querySelector('.fc-story-reader__grid').scrollTop=0;
    readingPage.scrollTop=0;
    heading.focus({preventScroll:true});
    return true;
  }
  // Preserve old story bookmarks and the non-script reading fallback.
  const archive = document.querySelector('.fc-sacred-retellings');
  function openBookmarkedStory() {
    const id = location.hash.slice(1);
    if(id!==dismissedId)dismissedId=null;
    if(id===dismissedId)return;
    if (!/^story-[a-z]+-\d+$/.test(id)) return;
    const opener = document.getElementById(id.replace(/^story-/, 'sacred-'))?.querySelector('a');
    const fallback = document.querySelector('a[href="#sacred-collection"]');
    show(id, opener?.getClientRects().length ? opener : fallback);
  }
  if (archive) archive.hidden = true;
  window.addEventListener('hashchange', openBookmarkedStory);
  window.addEventListener('pageshow', openBookmarkedStory);
  window.addEventListener('click', event => {
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const link=event.target.closest('a[href]');if(!link)return;
    const url=new URL(link.href);
    if(url.origin!==location.origin||url.pathname!==location.pathname||!/^#story-[a-z]+-\d+$/.test(url.hash))return;
    if(!show(url.hash.slice(1),link))return;
    event.preventDefault();event.stopImmediatePropagation();
  },true);
})();
