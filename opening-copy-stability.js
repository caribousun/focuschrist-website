/* Keep authored introductory text stable when mobile browser chrome changes.
   A true width/orientation change can select the appropriate responsive variant.
   Nothing here changes the artwork, font, title, links, or navigation. */
(() => {
  'use strict';
  const openingSelector = '[data-fc-opening-prepared], [data-fc-authored-retention-opening]';
  const copySelector = '.fc-page-intro-copy, .fc-opening-wide-copy, .fc-opening-compact-copy, [data-fc-main-optional], [data-fc-rich-owner], [data-fc-rich-wide], [data-fc-rich-compact]';
  const retainedSelector = '#fc-opening-retained :is(.fc-prepared-authored-retained,.fc-prepared-retained-lead,.fc-prepared-main-optional-below,.fc-prepared-directory-retained,.fc-prepared-gc-retained-lead,[data-fc-rich-retained])';
  const originals = new Map();
  let lastWidth = 0;
  let queued = false;
  function restore() {
    for (const [element, original] of originals) {
      if (original.value) element.style.setProperty('display',original.value,original.priority);
      else element.style.removeProperty('display');
    }
    originals.clear();
  }
  function lock() {
    queued=false;
    const opening=document.querySelector(openingSelector);
    if (!opening || !opening.querySelector('.fc-unified-continue,.timeline-opening-continue,.scrollcue')) return;
    // The Emma authored intrinsic fitter owns its own variants. Never override it.
    if (opening.hasAttribute('data-fc-authored-retention-opening')) return;
    const viewport=window.visualViewport;
    if (viewport && viewport.scale>1.05) return;
    const width=document.documentElement.clientWidth;
    if(width!==lastWidth){restore();lastWidth=width;}
    const nodes=[...opening.querySelectorAll(copySelector),...document.querySelectorAll(retainedSelector)]
      .filter(e=>!originals.has(e));
    // Read every initial display before writing any, so no variant can
    // accidentally influence the measured choice of another.
    const choices=nodes.map(element=>({element,display:getComputedStyle(element).display,
      value:element.style.getPropertyValue('display'),priority:element.style.getPropertyPriority('display')}));
    for(const {element,display,value,priority} of choices){
      originals.set(element,{value,priority});
      element.style.setProperty('display',display,'important');
    }
  }
  function schedule(){if(queued)return;queued=true;queueMicrotask(lock);}
  const observer=new MutationObserver(schedule);
  observer.observe(document.documentElement,{childList:true,subtree:true});
  // Do not subscribe to visualViewport resize: URL bars and pinch zoom are not
  // new content-layout decisions.
  addEventListener('resize',()=>{if(document.documentElement.clientWidth!==lastWidth)lock();},{passive:true});
  document.addEventListener('DOMContentLoaded',()=>{lock();observer.disconnect();},{once:true});
})();
