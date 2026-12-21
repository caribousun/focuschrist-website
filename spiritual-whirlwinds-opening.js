(function(){
  function init() {
    const start=document.querySelector('.fc-topic-opening .fc-unified-continue');
    const destination=document.getElementById('andersen-message');
    start?.addEventListener('click',e=>{
      if(e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||!destination)return;
      e.preventDefault();
      if(location.hash!=='#andersen-message')history.pushState(null,'','#andersen-message');
      destination.tabIndex=-1;
      destination.focus({preventScroll:true});
      destination.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
    });
    document.querySelector('[data-focuschrist-back-to-top]')?.addEventListener('click',()=>{
      const top=document.querySelector('.nav[data-focuschrist-header="standard"]')||document.querySelector('main');
      if(!top)return;
      if(!top.hasAttribute('tabindex')){
        top.tabIndex=-1;
        top.addEventListener('blur',()=>top.removeAttribute('tabindex'),{once:true});
      }
      top.focus({preventScroll:true});
      scrollTo({top:0,left:0,behavior:'instant'});
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
