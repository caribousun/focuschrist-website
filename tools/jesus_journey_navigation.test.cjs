const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const repo=path.resolve(__dirname,'..');
const code=fs.readFileSync(path.join(repo,'jesus-journey.js'),'utf8');
const firstFrame=fs.readFileSync(path.join(repo,'jesus-journey-first-frame.js'),'utf8');
function setup(hash='',evaluate=true,route='jesus-christ/mortal-ministry.html'){
 const dom=new JSDOM(fs.readFileSync(path.join(repo,route),'utf8'),{url:'https://focuschrist.com/'+route+hash,runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,errors=[],scrolls=[];
 w.HTMLElement.prototype.scrollIntoView=function(){scrolls.push(this.id||this.className)};
 w.addEventListener('error',e=>errors.push(e.message));
 const run=()=>w.eval(w.document.querySelector('[data-jj-static-controls]')?firstFrame:code);
 if(evaluate)run();return {w,d:w.document,errors,scrolls,run,close:()=>w.close()};
}
function links(s){return [...s.d.querySelectorAll('.jj-local-nav a[href^="#"]')];}
function sections(s){return links(s).map(a=>s.d.getElementById(a.hash.slice(1)));}
function full(s){assert(sections(s).length>0);assert(sections(s).every(c=>c&&!c.hidden));}
function menu(s){return s.d.querySelector('.jj-chapter-picker');}
function jump(s,i){const a=links(s).filter(x=>!x.hidden)[i];menu(s).open=true;a.click();assert.equal(menu(s).open,false);assert.equal(s.w.location.hash,a.hash);assert.equal(a.getAttribute('aria-current'),'step');full(s);return s.d.getElementById(a.hash.slice(1));}
function routes(){const a=['answers/abrahamic-covenant.html','answers/god-our-heavenly-father.html','answers/holy-ghost.html','answers/jesus-christ-latter-day-saint-beliefs.html','answers/plan-of-salvation.html','birth-of-christ.html'];function walk(d){for(const e of fs.readdirSync(path.join(repo,d),{withFileTypes:true})){const r=d+'/'+e.name;if(e.isDirectory())walk(r);else if(r.endsWith('.html'))a.push(r)}}walk('jesus-christ');return a;}
const tick=()=>new Promise(r=>setTimeout(r,50));
function historyStep(s,method){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Expected history popstate')),2000);s.w.addEventListener('popstate',()=>{clearTimeout(timer);resolve();},{once:true});s.w.history[method]();});}
test('every real chapter reader exposes all sections before and after initialization, with one accessible directory',()=>{
 let count=0;for(const route of routes()){const s=setup('',false,route);try{if(!links(s).length)continue;count++;full(s);s.run();full(s);assert.equal(s.d.querySelectorAll('.jj-chapter-picker').length,1,route);assert.equal(s.d.querySelectorAll('.jj-mode,.jj-chapter-steps').length,0,route);assert.equal(menu(s).querySelector('summary').textContent,'Jump to a chapter');const visible=links(s).filter(a=>!a.hidden);for(const [i,a] of visible.entries()){assert.equal(a.querySelector('.jj-chapter-number').textContent,String(i+1).padStart(2,'0'));assert.equal(a.querySelector('.jj-chapter-number').getAttribute('aria-hidden'),'true');assert.equal(a.getAttribute('aria-label'),a.querySelector('.jj-chapter-label').textContent);const c=jump(s,i);assert(c.contains(s.d.activeElement)||c===s.d.activeElement);assert(s.scrolls.includes(c.id));}assert.deepEqual(s.errors,[],route)}finally{s.close()}}
 assert.equal(count,82);
});
test('nested chapter and picture hashes land on exact anchors and retain every chapter',async()=>{for(const hash of ['#transfiguration','#picture-mm-transfiguration']){const s=setup(hash);try{await tick();full(s);assert(s.scrolls.includes(hash.slice(1)));assert.equal(s.errors.length,0)}finally{s.close()}}});
test('Back and Forward preserve bookmarked chapter selection without hiding content',async()=>{const s=setup();try{jump(s,0);jump(s,1);await historyStep(s,'back');await tick();full(s);assert.equal(s.w.location.hash,links(s).filter(a=>!a.hidden)[0].hash);await historyStep(s,'forward');await tick();full(s);assert.equal(s.w.location.hash,links(s).filter(a=>!a.hidden)[1].hash);assert.deepEqual(s.errors,[])}finally{s.close()}});
test('malformed hashes, modified clicks and print retain all content',async()=>{const s=setup('#%E0%A4%A');try{await tick();full(s);const a=links(s).filter(x=>!x.hidden)[1];a.addEventListener('click',e=>e.preventDefault());a.dispatchEvent(new s.w.MouseEvent('click',{bubbles:true,ctrlKey:true}));assert.equal(s.w.location.hash,'#%E0%A4%A');for(const k of ['beforeprint','afterprint']){s.w.dispatchEvent(new s.w.Event(k));full(s);}assert.deepEqual(s.errors,[])}finally{s.close()}});
test('grouped sections retain subordinate bookmarks and numbered leader choices',async()=>{const s=setup('',false);try{const cs=sections(s);cs[1].dataset.chapterGroup=cs[0].id;cs[2].dataset.chapterGroup=cs[0].id;s.run();full(s);assert(links(s)[1].hidden&&links(s)[2].hidden);s.w.location.hash='#'+cs[2].id;await tick();assert(s.scrolls.includes(cs[2].id));full(s);jump(s,1);full(s)}finally{s.close()}});
test('invalid grouping fails open, preserving original content, links and anchors',()=>{const s=setup('',false);try{sections(s)[1].dataset.chapterGroup='missing';s.run();full(s);assert(links(s).every(a=>!a.hidden));assert.deepEqual(s.errors,[])}finally{s.close()}});
test('Birth preserves thirteen existing bookmarks, narrative opening pictures, and focus',()=>{const s=setup('',false,'birth-of-christ.html');try{const cs=sections(s);assert.equal(cs.length,13);assert(cs.every(c=>c.matches('[data-connected-study].jj-chapter')&&!c.hidden));for(const c of cs.slice(0,-1)){let node=c.querySelector('h2').nextElementSibling,paragraphs=0;while(node&&node.tagName!=='FIGURE'){paragraphs+=node.tagName==='P'?1:node.querySelectorAll('p').length;node=node.nextElementSibling;}assert(node&&paragraphs<=2,c.id+' picture within two opening paragraphs');}assert.equal(s.d.querySelector('#mary-and-elisabeth figure').dataset.birthArt,'08-annunciation');assert.equal(s.d.querySelector('#temple-witnesses figure').dataset.birthArt,'15-simeon');assert.equal(s.d.querySelectorAll('#continue-study img').length,4);s.run();for(let i=0;i<links(s).filter(a=>!a.hidden).length;i++)jump(s,i);full(s);assert.deepEqual(s.errors,[])}finally{s.close()}});
