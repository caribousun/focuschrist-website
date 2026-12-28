/* Use a distinct existing illustrated comparison image on the early destination card,
   leaving the standard Continue studying rail's destination hero intact. */
(function(){
  'use strict';
  if(!document.querySelector('main[data-bom-refinement]'))return;
  function update(){
    const img=document.querySelector('#continue-study .fc-study-grid > article:first-child .fc-choice-media img');
    if(!img)return false;
    if(img.getAttribute('src')==='/assets/heroes/topics/bible-bom-full.webp'){
      img.setAttribute('src','/assets/page-art/topics/paired-scripture-study-800.webp');
    }
    return true;
  }
  if(update())return;
  const root=document.getElementById('continue-study');
  if(!root)return;
  const observer=new MutationObserver(()=>{if(update())observer.disconnect()});
  observer.observe(root,{childList:true,subtree:true});
  window.setTimeout(()=>observer.disconnect(),10000);
}());
