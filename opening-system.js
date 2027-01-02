/* Parser-time geometry only. Called after hero and title, before the authored Continue exists.
   No text, hero, layout wrapper, source or DOM relocation. Recalculate only on real viewport resize. */
(function(){'use strict';
const installed=new WeakMap();
window.fcContinueLockMetrics=function(opening){
 if(!opening)return;
 if(installed.has(opening)){installed.get(opening)();return;}
 const visual=window.visualViewport;
 const stage=opening.closest('.fc-topic-opening,.gc-page-opening,.topsec');
 const staticTop=['main','cfm','lives','research','covenant','timeline'].includes(opening.dataset.fcHomeCtaProfile);
 function measure(){
  if(visual&&visual.scale>1.05)return;
  const top=opening.getBoundingClientRect().top+scrollY;
  if(!stage&&!staticTop&&opening.style.getPropertyValue('--fc-cta-actual-top')!==top+'px')opening.style.setProperty('--fc-cta-actual-top',top+'px');
  const border=parseFloat(getComputedStyle(opening).borderBottomWidth)||0;
  opening.style.setProperty('--fc-cta-bottom-padding',(21-border)+'px');
 }
 installed.set(opening,measure);measure();addEventListener('resize',measure,{passive:true});
 if(visual)visual.addEventListener('resize',measure,{passive:true});
 if(!stage&&!staticTop&&window.ResizeObserver){const observer=new ResizeObserver(measure);document.querySelectorAll('.nav,.fc-visual-hero,[data-covenant-hero-slot],.cfm-desktop-picture,.gc-intro-visual').forEach(e=>{if(!opening.contains(e))observer.observe(e)});}
};
})();

/* Keep authored introductory text stable when mobile browser chrome changes.
   A true width/orientation change can select the appropriate responsive variant.
   Nothing here changes the artwork, font, title, links, or navigation. */
(() => {
  'use strict';
  const openingSelector = '[data-fc-home-cta-lock]';
  const copySelector = '.fc-page-intro-copy, .fc-opening-wide-copy, .fc-opening-compact-copy, [data-fc-main-optional], [data-fc-rich-owner], [data-fc-rich-wide], [data-fc-rich-compact], [data-fc-wide-copy], [data-fc-compact-copy], .fc-prepared-opening-lead, [data-fc-fit-lede], .introcopy, [data-fc-companion-wide], [data-fc-companion-summary], [data-fc-emma-lede], [data-fc-opening-placement="wide"]';
  const retainedSelector = ':is(#fc-opening-retained,[data-fc-fit-new-retained],.fc-authored-retained-mobile,[data-fc-rich-retained]) :is(.fc-prepared-authored-retained,.fc-prepared-retained-lead,.fc-prepared-main-optional-below,.fc-prepared-directory-retained,.fc-prepared-gc-retained-lead,[data-fc-rich-retained], [data-fc-opening-placement="compact"])';
  const root = document.documentElement;
  root.setAttribute('data-fc-opening-controller','');
  let initialReady = false, lockedHeight = 0;
  let initialTimer;
  function mayRefit(){return scrollY===0&&!document.activeElement?.matches('input,textarea,select,[contenteditable=true]')&&(window.visualViewport?.scale||1)<=1.05;}
  function smallHeight() {
    const meter=document.createElement('div');
    Object.assign(meter.style,{position:'fixed',left:'-100000px',top:'0',width:'1px',height:'100svh',visibility:'hidden',pointerEvents:'none'});
    document.body.append(meter);
    const height=Math.floor(Math.min(innerHeight,window.visualViewport?.height||innerHeight,meter.getBoundingClientRect().height||innerHeight));
    meter.remove();
    return height;
  }
  const originals = new Map();
  const geometryOriginals=[];
  const mediaOriginals=new Map();
  function remember(element, property, value) {
    geometryOriginals.push({element,property,value:element.style.getPropertyValue(property),priority:element.style.getPropertyPriority(property)});
    element.style.setProperty(property,value,'important');
  }
  function restoreGeometry(){
    for(const {element,property,value,priority} of geometryOriginals.splice(0).reverse()){
      if(value)element.style.setProperty(property,value,priority);
      else element.style.removeProperty(property);
    }
    for(const [source,media] of mediaOriginals){if(media===null)source.removeAttribute('media');else source.setAttribute('media',media);}
    mediaOriginals.clear();
  }
  function stabilizeGeometry(opening,width){
    if(width>700 || !matchMedia('(orientation:portrait)').matches)return;
    const hero=document.querySelector('.fc-visual-hero');
    const heroHeight=hero?.getBoundingClientRect().height;
    const openingMin=getComputedStyle(opening).minHeight;
    const height=smallHeight();lockedHeight=height;
    if(opening.hasAttribute('data-fc-home-cta-lock')){remember(document.body,'--fc-cta-stage-end',height+'px');remember(document.documentElement,'--fc-emma-usable-height',height+'px');remember(opening,'--fc-companion-usable-height',height+'px');}
    else {
      // Older authored openings may sit inside a viewport-sized flex shell.
      // Freeze its existing height and the opening's height together, rather
      // than letting the shell consume newly exposed address-bar space.
      const shell=opening.closest('.fc-topic-opening,.gc-page-opening,.cfm-hero,.topsec');
      const stageElements=shell&&shell!==opening?[shell,opening]:[opening];
      const dimensions=stageElements.map(element=>({element,height:element.getBoundingClientRect().height}));
      for(const {element,height:initialHeight} of dimensions){
        if(initialHeight>0){remember(element,'min-height',initialHeight+'px');remember(element,'height',initialHeight+'px');}
      }
    }
    if(heroHeight>0)remember(document.body,'--fc-mobile-hero-height',heroHeight+'px');
    else{
      for(const name of ['--fc-mobile-hero-height','--fc-prepared-hero-height','--cfm-mobile-hero-height']){
        const probe=document.createElement('div');Object.assign(probe.style,{position:'fixed',left:'-100000px',height:'var('+name+',0px)',width:'1px',visibility:'hidden'});document.body.append(probe);const v=probe.getBoundingClientRect().height;probe.remove();if(v>0)remember(document.body,name,v+'px');
      }
    }
    // Keep the same source that the existing author-approved picture media
    // selection chose at initial layout. Restore media queries on rotation.
    const sources=[...document.querySelectorAll('.fc-visual-hero picture source')];
    if(sources.some(source=>/height/i.test(source.media))){
      const chosen=sources.find(source=>!source.media||matchMedia(source.media).matches);
      for(const source of sources){mediaOriginals.set(source,source.getAttribute('media'));source.media=source===chosen?'all':'not all';}
    }
  }
  let lastWidth = 0;
  let queued = false;
  let forceRetained=false, richFull=false, boundaryElement=null, boundaryHeight=0;
  function establishBoundary(opening) {
    if(boundaryElement)return;
    // Begin the next painted section outside the complete first-screen stage.
    let node=opening.closest('.fc-topic-opening,.gc-page-opening,.cfm-hero,.topsec')||opening, next=null;
    while(node&&node!==document.body&&!next){
      for(let candidate=node.nextElementSibling;candidate;candidate=candidate.nextElementSibling){
        if(!candidate.matches('.fc-visual-hero,.gc-intro-visual,.cfm-desktop-picture,figure.fc-life-hero,[data-covenant-hero-slot]')&&!/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(candidate.tagName)&&getComputedStyle(candidate).display!=='none'&&candidate.getBoundingClientRect().height>0){next=candidate;break;}
      }
      if(!next)node=node.parentElement;
    }
    if(!next)return;
    const y=next.getBoundingClientRect().top+scrollY;
    const extra=Math.max(0,boundaryHeight+12-y);
    if(extra>.5){const margin=parseFloat(getComputedStyle(next).marginTop)||0;remember(next,'margin-top',Math.ceil(margin+extra)+'px');}
    boundaryElement=next;next.setAttribute("data-fc-opening-boundary","");
  }

  function selectCopy(opening,width,refit) {
    const root=document.documentElement;
    const cue=opening.querySelector('.fc-unified-continue,.timeline-opening-continue,.scrollcue');
    if(!cue)return;
    const mobile=width<=700&&matchMedia('(orientation:portrait)').matches;
    const meter=document.createElement('div');Object.assign(meter.style,{position:'fixed',left:'-100000px',top:'0',height:'var(--fc-cta-stage-end,100svh)',width:'1px',visibility:'hidden'});document.body.append(meter);const stage=meter.getBoundingClientRect().height||innerHeight;meter.remove();
    function fits(gap=8){
      const r=cue.getBoundingClientRect();
      const visible=[...opening.querySelectorAll('h1,p,.lede,.introcopy')].filter(e=>getComputedStyle(e).display!=='none'&&e.getClientRects().length);
      const bottom=Math.max(...visible.map(e=>e.getBoundingClientRect().bottom));
      return r.bottom+scrollY<=stage-21+.75&&r.top-bottom>=gap;
    }
    function display(element,value){if(element)remember(element,'display',value);}
    // A companion reading introduction has authored full, first-sentence and short choices.
    const full=opening.querySelector('[data-fc-companion-wide]');
    if(full){
      const first=opening.querySelector('[data-fc-companion-summary="first"]'),short=opening.querySelector('[data-fc-companion-summary="short"]');
      let choice='none';
      for(const [mode,node] of [['full',full],['first',first],['short',short]]){
        if(!node||mode==='full'&&width<=1020)continue;
        display(full,'none');display(first,'none');display(short,'none');display(node,'block');
        if(fits()){choice=mode;break;}
      }
      if(choice==='none'){display(full,'none');display(first,'none');display(short,'none');}
      opening.dataset.fcCompanionFit=choice;forceRetained=choice!=='full';return;
    }
    // Two authored paragraphs: the first is the lead, the second may continue below.
    if(opening.querySelector('[data-fc-emma-lede]')){
      const lead=opening.querySelector('[data-fc-emma-lede][data-fc-opening-placement="wide"]');
      const extra=opening.querySelector('[data-fc-opening-placement="wide"]:not([data-fc-emma-lede])');
      root.removeAttribute('data-fc-emma-fit-pending');root.setAttribute('data-fc-emma-fit-ready','');
      const retainedWide=refit&&root.hasAttribute('data-fc-emma-retain-wide');
      const retainedLead=refit&&root.hasAttribute('data-fc-emma-retain-lede');
      root.removeAttribute('data-fc-emma-retain-wide');root.removeAttribute('data-fc-emma-retain-lede');
      // Reserve breathing room while the mobile browser chrome settles. Do not
      // upgrade an already-displayed compact variant on a height-only correction.
      if(retainedWide||!fits(mobile&&!refit?72:8)){
        root.setAttribute('data-fc-emma-retain-wide','');
        if(retainedLead||!fits())root.setAttribute('data-fc-emma-retain-lede','');
      }
      return;
    }
    // Paired full/compact strings or optional second paragraph. Wording remains authored.
    const richOwner=opening.querySelector('[data-fc-rich-owner]');
    if(richOwner){
      const wide=richOwner.querySelector('[data-fc-rich-wide],.fc-opening-wide-copy,[data-fc-wide-copy]')||richOwner;
      const compact=richOwner.querySelector('[data-fc-rich-compact],.fc-opening-compact-copy,[data-fc-compact-copy]');
      if(wide!==richOwner)display(richOwner,'block');
      display(wide,wide===richOwner?'block':'inline');display(compact,'none');
      if(!fits()){
        display(wide,'none');if(compact){display(richOwner,'block');display(compact,'inline');if(!fits())display(richOwner,'none');}
        forceRetained=true;
      }else{forceRetained=false;richFull=true;}
      return;
    }
    // Unpaired optional copy already exists in the continuation.
    const optional=opening.querySelector('[data-fc-main-optional], [data-fc-prepared-optional-copy] .fc-page-intro-copy');
    if(optional&&!fits()){display(optional,'none');forceRetained=true;}const fitLead=opening.querySelector('[data-fc-fit-lede]');if(fitLead&&!fits()){display(opening.querySelector('.fc-page-intro-copy'),'none');forceRetained=true;if(!fits())display(fitLead,'none');}
  }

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
    window.fcContinueLockMetrics?.(opening);
    const viewport=window.visualViewport;
    if (viewport && viewport.scale>1.05) return;
    const width=document.documentElement.clientWidth;
    const mobile=width<=700&&matchMedia('(orientation:portrait)').matches;
    const smaller=mobile&&mayRefit()&&lockedHeight>0&&smallHeight()<lockedHeight-1;
    if(width!==lastWidth||smaller){
      const refit=width===lastWidth;
      restore();restoreGeometry();lastWidth=width;forceRetained=false;richFull=false;if(boundaryElement)boundaryElement.removeAttribute("data-fc-opening-boundary");boundaryElement=null;
      const meter=document.createElement('div');Object.assign(meter.style,{position:'fixed',left:'-100000px',top:'0',height:'100lvh',width:'1px',visibility:'hidden'});document.body.append(meter);
      boundaryHeight=Math.max(innerHeight,window.visualViewport?.height||0,meter.getBoundingClientRect().height);meter.remove();
      stabilizeGeometry(opening,width);
      window.fcContinueLockMetrics?.(opening);
      if(width<=700&&matchMedia('(orientation:portrait)').matches){
        const style=getComputedStyle(opening);
        for(const property of ['row-gap','padding-top','padding-bottom'])remember(opening,property,style.getPropertyValue(property));
        for(const child of opening.querySelectorAll('.fc-container--standard,.jj-wrap,h1,p,.lede,.introcopy')){
          const cs=getComputedStyle(child);
          for(const property of child.matches('.fc-container--standard,.jj-wrap')?['row-gap','padding-top','padding-bottom']:['font-size','line-height','margin-top','margin-bottom','letter-spacing'])remember(child,property,cs.getPropertyValue(property));
        }
        selectCopy(opening,width,refit);
      }else{selectCopy(opening,width,refit);}
    }
    const nodes=[...opening.querySelectorAll(copySelector),...document.querySelectorAll(retainedSelector)]
      .filter(e=>!originals.has(e));
    // Read every initial display before writing any, so no variant can
    // accidentally influence the measured choice of another.
    const choices=nodes.map(element=>({element,display:richFull&&element.hasAttribute('data-fc-rich-retained')?'none':forceRetained&&element.matches(retainedSelector)?'block':getComputedStyle(element).display,
      value:element.style.getPropertyValue('display'),priority:element.style.getPropertyPriority('display')}));
    for(const {element,display,value,priority} of choices){
      originals.set(element,{value,priority});
      element.style.setProperty('display',display,'important');
    }
    establishBoundary(opening);
  }
  // Use the final authored DOM and loaded layout styles, not a partial parser tree.
  // The CSS keeps the initial text/cue unpainted until the initial choice is ready;
  // the artwork remains visible throughout.
  function reveal(){
    if(initialReady)return;
    try{lock();}finally{
      initialReady=true;
      root.setAttribute('data-fc-opening-ready','');
      clearTimeout(initialTimer);
    }
  }
  function quietStart(){
    if(initialReady)return;
    clearTimeout(initialTimer);
    initialTimer=setTimeout(()=>requestAnimationFrame(reveal),100);
  }
  function resize(){
    if(!initialReady){if(document.readyState!=='loading')quietStart();return;}
    if(document.documentElement.clientWidth!==lastWidth||mayRefit())lock();
  }
  function begin(){
    quietStart();
    // Fonts can finish after DOMContentLoaded. Recheck before revealing if they
    // finish during initial startup; never swap copy after a reading gesture.
    document.fonts?.ready.then(()=>{if(!initialReady)quietStart();});
    setTimeout(reveal,400);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',begin,{once:true});
  else begin();
  addEventListener('resize',resize,{passive:true});
  window.visualViewport?.addEventListener('resize',resize,{passive:true});
  addEventListener('pageshow',resize,{passive:true});
  // Handle repeated taps and zero-height authored anchor markers. A native
  // hash link remains the fallback when the controller is not available.
  window.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const cue=event.target.closest?.(openingSelector+' :is(a.fc-unified-continue,a.timeline-opening-continue,a.scrollcue)');
    const hash=cue?.getAttribute('href');
    if(!hash||!hash.startsWith('#')||hash.length<2)return;
    let id;try{id=decodeURIComponent(hash.slice(1));}catch{return;}
    const target=document.getElementById(id);
    if(!target)return;
    let destination=target;
    if(target.getBoundingClientRect().height<1){
      let node=target;
      while(node&&node!==document.body){
        const next=node.nextElementSibling;
        if(next&&next.getBoundingClientRect().height>1){destination=next;break;}
        if(next){node=next;continue;}node=node.parentElement;
      }
    }
    event.preventDefault();event.stopImmediatePropagation();
    // Synthetic markers do not replace the article bookmark. Same-URL history
    // preserves native Back/Forward reading position instead of re-scrolling an
    // empty marker via a legacy hash listener.
    const synthetic=target.hasAttribute('data-fc-home-continue-target');
    try{
      if(synthetic){
        const state=history.state&&typeof history.state==='object'?history.state:{};
        if(state.fcOpeningContinue!==id)history.pushState({...state,fcOpeningContinue:id},'',location.href);
      }else if(location.hash!==hash)history.pushState(null,'',hash);
    }catch{if(!synthetic&&location.hash!==hash)location.hash=hash;}
    // The existing shared animation owns the only smooth Continue motion.
    // The header module no longer cancels it on a height-only browser-toolbar
    // resize. Native smooth anchor scrolling is the no-module fallback.
    if(window.FocusContinueScroll?.to) {
      window.FocusContinueScroll.to(destination,{from:cue});
    } else {
      if(!destination.hasAttribute('tabindex')){
        destination.setAttribute('tabindex','-1');
        destination.addEventListener('blur',()=>destination.removeAttribute('tabindex'),{once:true});
      }
      try{destination.focus({preventScroll:true});}catch{}
      destination.scrollIntoView({block:'start',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
  },true);
})();
