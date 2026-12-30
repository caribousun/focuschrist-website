/* Same-origin visual review tool; no external data or browser automation dependency. */
'use strict';
const page = document.getElementById('page'), size = document.getElementById('size');
const preview = document.getElementById('preview'), stage = document.getElementById('stage');
const report = document.getElementById('report');
let mediaIndex = -1;
function fit() {
  const [width,height] = size.value.split(',').map(Number);
  const scale = Math.min(1,(document.documentElement.clientWidth-32)/width);
  preview.style.width=width+'px'; preview.style.height=height+'px'; preview.style.transform=`scale(${scale})`;
  stage.style.height=height*scale+'px';
}
function openPage() {
  mediaIndex=-1; fit();
  return new Promise((resolve,reject)=>{
    let settling=false;
    const previousDocument=preview.contentDocument;
    const timer=setTimeout(()=>{clearInterval(poll);reject(new Error('Page load timed out: '+page.value));},20000);
    preview.src='../'+page.value+'?layout-review='+Date.now();
    const poll=setInterval(async()=>{
      const d=preview.contentDocument;
      if(settling||!d||d===previousDocument||d.URL!==preview.src||!d.querySelector('h1')||d.readyState==='loading')return;
      settling=true;clearInterval(poll);
      await Promise.race([d.fonts.ready,new Promise(done=>setTimeout(done,2000))]);
      await new Promise(done=>setTimeout(done,350));
      clearTimeout(timer);resolve();
    },100);
  });
}
// Scenic coverage is a separate audit observation, not a geometry verdict.
// Findings are review candidates: wrapper, caption and interactive/gallery cases
// require classification. No selector allowlist is used to admit reading surfaces.
function measureReadingSurfaces(frame,pagePath) {
 const d=frame.contentDocument,w=frame.contentWindow;
 const main=d.querySelector('main,[role="main"]')||d.body;
 const elements=[...main.querySelectorAll('section,article,figure,figcaption,div,aside,form,nav,a')];
 const continuation=d.querySelector('#related-studies');
 if(continuation&&!main.contains(continuation))elements.push(continuation,...continuation.querySelectorAll('article,section,div,a'));
 const styles=new WeakMap(),bounds=new WeakMap();
 const st=e=>{if(!styles.has(e))styles.set(e,w.getComputedStyle(e));return styles.get(e)};
 const box=e=>{if(!bounds.has(e))bounds.set(e,e.getBoundingClientRect());return bounds.get(e)};
 const hasURL=s=>s.includes('url(');
 const alpha=color=>{
   if(!color||color==='transparent')return 0;
   const m=color.match(/rgba\([^,]+,[^,]+,[^,]+,\s*([^\)]+)\)/);
   return m?Number(m[1]):color.startsWith('rgb(')?1:0;
 };
 const solidOpacity=s=>{
   const base=alpha(s.backgroundColor);
   if(hasURL(s.backgroundImage))return 0;
   if(!s.backgroundImage.includes('gradient'))return base;
   const a=[...s.backgroundImage.matchAll(/rgba?\([^\)]+\)/g)].map(v=>alpha(v[0]));
   const gradient=a.length?Math.min(...a):0;
   return 1-(1-base)*(1-gradient);
 };
 const paintInfo=e=>{
   const s=st(e),before=w.getComputedStyle(e,'::before'),after=w.getComputedStyle(e,'::after');
   const urls=[s.backgroundImage,before.backgroundImage,after.backgroundImage];
   const url=urls.some(hasURL);
   // Report a nearly opaque full-cover scrim even when the scene URL exists.
   // The raw CSS is retained for visual confirmation; do not treat the estimate as a pixel contrast score.
   const opaqueScrim=urls.some(z=>{const k=z.indexOf('url(');if(k<0)return false;
     const a=[...z.slice(0,k).matchAll(/rgba?\([^\)]+\)/g)].map(v=>alpha(v[0]));
     return a.length>=2&&Math.min(...a)>=.85;
   });
   const r=box(e);
   const media=[...e.querySelectorAll(':scope > img,:scope > picture img,:scope > .fc-choice-media img,:scope > .fc-choice-media,:scope > .fc-continuation-media img,:scope > .fc-continuation-media')].filter(x=>{
     const b=box(x);return st(x).display!=='none'&&b.width>=r.width*.88&&b.height>=r.height*.75&&(st(x).position==='absolute'||x.parentElement&&st(x.parentElement).position==='absolute')
   });
   const covering=media.length>0;
   return {scene:url||covering,opaqueScrim,backgroundImage:s.backgroundImage,backgroundColor:s.backgroundColor,
     before:before.backgroundImage,after:after.backgroundImage,solidOpacity:solidOpacity(s),
     coveringMedia:media.map(x=>({src:x.currentSrc||x.getAttribute('src')||x.querySelector('img')?.getAttribute('src')||'',width:Math.round(box(x).width),height:Math.round(box(x).height),natural:x.naturalWidth||x.querySelector('img')?.naturalWidth||0}))};
 };
 const paints=new WeakMap(),paint=e=>{if(!paints.has(e))paints.set(e,paintInfo(e));return paints.get(e)};
 const rows=[],counts={},groups=new Map();
 const closedDisclosures=[...main.querySelectorAll('details:not([open])')].filter(e=>box(e).width>0&&box(e).height>0).length;
 const explicitExceptions={gallery:0,interactiveWorkspace:0};
 for(const e of elements){
   const r=box(e),s=st(e);
   if(r.width<168||r.height<90||s.display==='none'||s.visibility==='hidden'||e.closest('dialog,template,[hidden],[aria-hidden="true"],footer,header:not(.fc-history-ask-heading)'))continue;
   const closed=e.closest('details:not([open])');
   if(closed&&e!==closed&&!e.closest('summary'))continue;
   let heading=e.querySelector(':scope > h2,:scope > h3,:scope > h4,:scope > div > h2,:scope > div > h3,:scope > div > h4,:scope > header > h2,:scope > header > h3');
   if(!heading&&e.matches('section,aside,figure,figcaption,article,form'))heading=e.querySelector('h2,h3,h4');
   if(!heading&&e.matches('figcaption'))heading=e.querySelector(':scope > strong,:scope > b,:scope > div > strong');
   if(!heading&&e.matches('form'))heading=e.querySelector('label');
   // Long reading links are cards; ordinary pills and navigation links have no block heading.
   if(e.matches('a')&&!heading)continue;
   const minText=e.matches('a,figcaption')?42:70;
   if(!heading||(e.innerText||e.textContent||'').trim().length<minText)continue;
   const own=paint(e),title=(heading.innerText||heading.textContent||'').trim().slice(0,100);
   let obscured=own.solidOpacity>=.90,transmission=1-own.solidOpacity,nearestScene=null;
   for(let p=e.parentElement,depth=0;p&&p!==main&&p!==d.body&&depth<9;p=p.parentElement,depth++){
       const q=paint(p);
       if(q.scene){nearestScene={tag:p.tagName,id:p.id,className:String(p.className||''),paint:q};break;}
       obscured ||= q.solidOpacity>=.90;transmission*=1-q.solidOpacity;
   }
   // Intentional gallery cards are still accounted for; don't mistake a photo
   // inventory caption or chart/interactive map label for a reading panel.
   const gallery=!!e.closest('.fc-gallery-card,.fc-sacred-card,.fc-sacred-retelling');
   const workspace=!!e.closest('.map-point,.map-content,.timeline-item,[data-timeline-workspace]');
   const state=own.scene?(own.opaqueScrim?'scene-heavy-scrim':'direct-scene'):nearestScene&&!obscured&&transmission>=.12&&!nearestScene.paint.opaqueScrim?'inherited-scene':
       nearestScene?'occluded-or-low-visibility':'no-scene';
   counts[state]=(counts[state]||0)+1;
   if(gallery)explicitExceptions.gallery++;
   if(workspace)explicitExceptions.interactiveWorkspace++;
   const exception=gallery?'gallery':workspace?'interactive-workspace':null;
   const row={tag:e.tagName,id:e.id,className:String(e.className||''),title,width:Math.round(r.width),height:Math.round(r.height),state,exception,
       own,nearestScene,estimatedTransmission:Math.round(transmission*100)/100};
   rows.push(row);
   if(state==='no-scene'||state==='occluded-or-low-visibility'||state==='scene-heavy-scrim'){
     const key=[e.tagName,row.className,e.parentElement?.className||'',state,exception||''].join('|');
     const q=groups.get(key)||{tag:row.tag,className:row.className,parentClass:String(e.parentElement?.className||''),state,exception,count:0,examples:[]};
     q.count++;if(q.examples.length<4)q.examples.push(row);groups.set(key,q);
   }
 }
 const legacy=[...d.querySelectorAll('.fc-history-art-panel > figcaption')].filter(e=>box(e).width>0&&box(e).height>0);
 const askPanel=d.querySelector('#ask-history > .fc-container--standard');
 const reviewGroups=[...groups.values()];
 return {scope:'visible rendered reading-surface candidates, default or currently selected reading mode',candidateCount:rows.length,counts,explicitExceptions,closedDisclosuresNotExamined:closedDisclosures,
   reviewCandidateCount:reviewGroups.reduce((n,r)=>n+r.count,0),reviewGroups,
   historyRegression:legacy.length||askPanel?{legacyCaptionCount:legacy.length,legacyCaptionDirectSceneCount:legacy.filter(e=>paint(e).scene).length,askOuterScene:!!askPanel&&paint(askPanel).scene}:null,
   caveat:'A URL, inherited scene, or geometric PASS does not prove visual quality. Review flagged components, ancestors, foreground media and actual paint at each tested width; do not count hidden chapters as checked.'};
}

// Actual pill-to-prose clearance, not margins alone. Record rounded controls
// only; intentional ordinary inline links, punctuation, and pill-to-pill gaps
// are not flagged. Closed/hidden content requires opening and measuring again.
function measurePillClearance(frame) {
 const d=frame.contentDocument,w=frame.contentWindow,root=d.querySelector('main,[role="main"]')||d.body;
 const scope=[root];const related=d.querySelector('#related-studies');if(related&&!root.contains(related))scope.push(related);
 const rows=[],flags=[];let excludedInlineLinks=0;
 const cache=new WeakMap();
 function textRects(e,directOnly=false){
   if(!e)return [];
   if(!directOnly&&cache.has(e))return cache.get(e);
   const nodes=directOnly?[...e.childNodes].filter(n=>n.nodeType===3):(()=>{const walk=d.createTreeWalker(e,4),all=[];for(let n=walk.nextNode();n;n=walk.nextNode())all.push(n);return all;})();
   const result=[];
   for(const n of nodes){
     if(n.parentElement?.closest('a,button,script,style,[hidden],[aria-hidden="true"]'))continue;
     const text=n.nodeValue||'',first=text.search(/[\p{L}\p{N}]/u);
     if(first<0)continue;
     const last=[...text.matchAll(/[\p{L}\p{N}]/gu)].at(-1);if(!last)continue;
     const range=d.createRange();range.setStart(n,first);range.setEnd(n,last.index+last[0].length);
     for(const r of range.getClientRects())if(r.width>0&&r.height>0)result.push({r,text:text.trim().slice(0,90)});
   }
   if(!directOnly)cache.set(e,result);return result;
 }
 for(const e of scope.flatMap(s=>[...s.querySelectorAll('a,button')])) {
   const s=w.getComputedStyle(e),r=e.getBoundingClientRect();
   if(r.width<12||r.height<24||s.visibility==='hidden'||e.querySelector('img,picture,svg')||s.display==='none'||e.closest('[hidden],[aria-hidden="true"],dialog:not([open])'))continue;
   const radius=parseFloat(s.borderTopLeftRadius)||0;
   const sourceRow=e.closest('.fc-study-visual-sources,.bsk-pill-row,.grief-story-source,.dc-sources,.pioneer-source-links,.hf-standalone-source,.jc-standalone-source');
   if(s.display==='inline'||radius<18&&!sourceRow){excludedInlineLinks++;continue;}
   const p=e.parentElement;
   const direct=textRects(p,true);
   // A pill beside (or line-wrapped next to) direct prose is a distinct case.
   // For an action/source row, measure preceding/following adjacent paragraphs.
   const neighbors=direct.map(v=>({...v,type:'embedded-prose'}));
   if(!direct.length){
     for(const container of [p, e])for(const sibling of [container.previousElementSibling,container.nextElementSibling]){
       if(sibling?.matches('p,blockquote,li')&&!sibling.contains(e))neighbors.push(...textRects(sibling).map(v=>({...v,type:'adjacent-prose'})));
     }
   }
   if(!neighbors.length)continue;
   let nearest=null;
   for(const v of neighbors){
     const b=v.r,dx=Math.max(0,r.left-b.right,b.left-r.right),dy=Math.max(0,r.top-b.bottom,b.top-r.bottom);
     const distance=Math.hypot(dx,dy);
     if(distance>48)continue;
     if(!nearest||distance<nearest.distance)nearest={distance,dx,dy,text:v.text,type:v.type};
   }
   if(!nearest)continue;
   const row={label:e.textContent.trim().slice(0,90),element:e.tagName.toLowerCase(),className:String(e.className||''),parent:p.tagName.toLowerCase()+'.'+String(p.className||''),section:e.closest('section[id],figure[id],article[id]')?.id||'',kind:nearest.type,gap:Math.round(nearest.distance*10)/10,dx:Math.round(nearest.dx*10)/10,dy:Math.round(nearest.dy*10)/10,nearText:nearest.text};
   rows.push(row);if(nearest.distance<8)flags.push(row);
 }
 const countByKind={};for(const x of rows)countByKind[x.kind]=(countByKind[x.kind]||0)+1;
 return {scope:'currently rendered study controls, rounded pills and labeled source rows; compact gaps are review candidates, not automatic defects',measured:rows.length,excludedInlineLinks,countByKind,reviewCandidateCount:flags.length,reviewCandidates:flags};
}

function measure(frame=preview,pagePath=page.value) {
 const d=frame.contentDocument,w=frame.contentWindow;
 const nav=d.querySelector('.nav'),hero=d.querySelector('.fc-visual-hero');
 const rows=[...d.querySelectorAll('.fc-study-feature')].flatMap(row=>{
  const prose=row.querySelector(':scope > div'),card=row.querySelector(':scope > .fc-resource-card');
  if(!prose||!card)return [];
  const p=prose.getBoundingClientRect(),c=card.getBoundingClientRect();
  const side=c.left>=p.right-1;
  return {key:card.dataset.resourceKey,sideBySide:side,proseHeight:Math.round(p.height),cardHeight:Math.round(c.height),excess:side?Math.round(c.height-p.height):0};
 });
 const n=nav?.getBoundingClientRect(),h=hero?.getBoundingClientRect();
 const intro=d.querySelector('.fc-page-intro'),introBottom=intro?.getBoundingClientRect().bottom;
 const actions=[...d.querySelectorAll('.fc-page-intro .fc-actions a,.fc-page-intro .fc-actions button')].map(a=>a.getBoundingClientRect().bottom);
 const actionsVisible=actions.every(bottom=>bottom<=w.innerHeight-8);
 const approvedHero=hero?.matches('.fc-home-hero,.fc-answer-detail-hero');
 const approvedHeroStyle=approvedHero?w.getComputedStyle(hero,'::before'):null;
 const approvedHeroExpectedSize=w.innerWidth<=700?'auto 120%':'100% auto';
 const approvedHeroExpectedPosition=w.innerWidth<=700?'50% 24%':'50% 50%';
 const approvedHeroCentered=!approvedHero||approvedHeroStyle.backgroundPosition===approvedHeroExpectedPosition||approvedHeroStyle.backgroundPosition==='center';
 const heroRatioFit=!hero||w.innerWidth<=700||hero.matches('.fc-answer-detail-hero')||Math.abs(h.height-(h.width*684/2048))<=1;
 const approvedRatioFit=!approvedHero||heroRatioFit;
 const approvedHeroFit=!approvedHero||((approvedHeroStyle.backgroundSize===approvedHeroExpectedSize||(approvedHeroExpectedSize==='100% auto'&&approvedHeroStyle.backgroundSize==='100%'))&&approvedHeroCentered&&approvedRatioFit);
 const headerHeightFit=!nav||Math.abs(n.height-(w.innerWidth>1020?52:62))<=1;
 const mobileFlow=w.innerWidth<=700;
 const openingVisible=mobileFlow||!introBottom||introBottom>=w.innerHeight-1;
 const openingAligned=mobileFlow||!introBottom||(introBottom>=w.innerHeight-1&&introBottom<=w.innerHeight+12);
 const nextTop=intro?.nextElementSibling?.getBoundingClientRect().top;
 const nextSectionHidden=mobileFlow||!nextTop||nextTop>=w.innerHeight-1;
 const rect = element => { const r=element.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}; };
 const container=intro?.querySelector('.fc-container--standard');
 const children=container?[...container.children].filter(e=>w.getComputedStyle(e).display!=='none').map(e=>({className:e.className,...rect(e)})):[];
 const pills=[...d.querySelectorAll('.fc-page-intro .fc-actions .fc-button')].map(e=>({text:e.textContent.trim(),...rect(e),font:w.getComputedStyle(e).fontSize,padding:w.getComputedStyle(e).padding}));
 const heroSnapshot=hero?[hero,...hero.querySelectorAll('img')].map(e=>({tag:e.tagName,...rect(e),styles:[null,'::before','::after'].map(pseudo=>{const s=w.getComputedStyle(e,pseudo);return Object.fromEntries(['height','width','min-height','aspect-ratio','background-image','background-size','background-position','object-fit','object-position','mask-image','transform'].map(k=>[k,s.getPropertyValue(k)]));})})):[];
 const textBounds=container?[...container.querySelectorAll('p,h1,a,button,.fc-page-intro-scripture')].map(e=>{const range=d.createRange();range.selectNodeContents(e);const r=range.getBoundingClientRect();const b=e.getBoundingClientRect();return {text:e.textContent.trim().slice(0,60),bottom:r.bottom,left:r.left,right:r.right,clipped:r.left<b.left-2||r.right>b.right+2||r.bottom>introBottom+1};}):[];
 const mobileBottomSpace=mobileFlow&&children.length?introBottom-children.at(-1).bottom:null;
 const mobileInterChildGaps=mobileFlow?children.slice(1).map((child,index)=>child.y-children[index].bottom):[];
 const mobileMaxInterChildGap=mobileInterChildGaps.length?Math.max(...mobileInterChildGaps):0;
 const compactMobileSpace=!mobileFlow||(mobileBottomSpace<=40&&mobileMaxInterChildGap<=40);
 const contentContained=children.every(r=>r.x>=-1&&r.right<=d.documentElement.clientWidth+1&&r.bottom<=introBottom+1)&&textBounds.every(r=>!r.clipped);
 return {pillClearance:measurePillClearance(frame),readingSurfaces:measureReadingSurfaces(frame,pagePath),container:container?rect(container):null,children,pills,heroSnapshot,textBounds,contentContained,mobileBottomSpace,mobileMaxInterChildGap,compactMobileSpace,heroHeight:h?.height,stylesheet:d.querySelector('link[href*="site-system.css?v=sha256-0ccb6509b7d972479358"]')?.getAttribute('href'),page:pagePath,viewport:[w.innerWidth,w.innerHeight],overflow:d.documentElement.scrollWidth>d.documentElement.clientWidth+1,introBottom,nextTop,openingVisible,openingAligned,nextSectionHidden,actionsVisible,heroRatioFit,headerHeightFit,approvedHeroFit,approvedRatioFit,approvedHeroExpectedSize,approvedHeroBackgroundSize:approvedHeroStyle?.backgroundSize,approvedHeroBackgroundPosition:approvedHeroStyle?.backgroundPosition,heroTop:h?.top,headerBottom:n?.bottom,heroClear:!h||!n||h.top>=n.bottom-1,rows};
}
document.getElementById('open').onclick=()=>openPage().then(()=>report.textContent=JSON.stringify(measure(),null,2));
document.getElementById('top').onclick=()=>{preview.contentWindow.scrollTo(0,0);mediaIndex=-1;};
document.getElementById('next').onclick=()=>{
 const d=preview.contentDocument,items=[...d.querySelectorAll('.fc-study-feature,.fc-resource-grid')];
 if(!items.length)return;mediaIndex=(mediaIndex+1)%items.length;
 const item=items[mediaIndex];preview.contentWindow.scrollTo(0,item.getBoundingClientRect().top+preview.contentWindow.scrollY-100);
 report.textContent=JSON.stringify(measure(),null,2);
};
document.getElementById('audit').onclick=async()=>{
 const results=[]; report.textContent='Audit running';
 let auditError=null;
 const scope=new URLSearchParams(location.search).get('scope');
 const jobs=[...page.options].filter(option=>scope==='primary'?!option.value.includes('/')&&option.value!=='404.html':scope==='detail'?option.value.includes('/')||option.value==='404.html':true);
 const selectedSizes=new URLSearchParams(location.search).get('sizes')?.split('|').map(v=>v.replace('x',','));
 const viewports=[...size.options].filter(option=>!selectedSizes||selectedSizes.includes(option.value));
 const expected=jobs.length*viewports.length;
 try {for(const option of jobs){
   page.value=option.value;
   for(const viewport of viewports){
     size.value=viewport.value;
     await openPage();
     results.push(measure());
     report.textContent=JSON.stringify({progress:results.length,total:expected,results},null,2);
   }
 }}catch(error){auditError=error.message;}
 const failures=results.filter(result=>!result.contentContained||!result.compactMobileSpace||result.overflow||!result.heroClear||!result.openingVisible||!result.openingAligned||!result.nextSectionHidden||!result.actionsVisible||!result.heroRatioFit||!result.headerHeightFit||!result.approvedHeroFit);
 const surfaceCandidateTotal=results.reduce((n,r)=>n+r.readingSurfaces.candidateCount,0);
 const surfaceFlagTotal=results.reduce((n,r)=>n+r.readingSurfaces.reviewCandidateCount,0);
 const pillClearanceTotal=results.reduce((n,r)=>n+r.pillClearance.measured,0);
 const pillClearanceReviewTotal=results.reduce((n,r)=>n+r.pillClearance.reviewCandidateCount,0);
 report.textContent=JSON.stringify({complete:true,pass:!auditError&&results.length===expected&&failures.length===0,geometryPass:!auditError&&results.length===expected&&failures.length===0,visualCoverage:{surfaceCandidateTotal,surfaceFlagTotal,pillClearanceTotal,pillClearanceReviewTotal,reviewStatus:(surfaceFlagTotal||pillClearanceReviewTotal)?'review-candidates-not-visual-pass':'no-candidates-flagged',note:'Geometry PASS is not a visual-design certification.'},error:auditError,expected,checked:results.length,failures,results},null,2);
 report.dataset.complete='true';report.dataset.pass=String(!auditError&&results.length===expected&&failures.length===0);
};
window.addEventListener('resize',fit);
fetch('../sitemap.xml').then(r=>r.text()).then(xml=>{
 const sitemap=new DOMParser().parseFromString(xml,'text/xml');
 for(const loc of sitemap.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9','loc')){
  const path=new URL(loc.textContent).pathname.slice(1)||'index.html';
  const option=document.createElement('option');option.value=path;option.textContent=path;page.append(option);
 }
 if(![...page.options].some(option=>option.value==='404.html')){
  const option=document.createElement('option');option.value='404.html';option.textContent='404.html';page.append(option);
 }
 const params=new URLSearchParams(location.search);
 page.value=params.get('page')||'ask.html';
 if(params.has('size'))size.value=params.get('size');
 return openPage();
}).then(()=>{report.textContent=JSON.stringify(measure(),null,2);if(new URLSearchParams(location.search).has('audit'))document.getElementById('audit').click();}).catch(error=>report.textContent=error.message);
