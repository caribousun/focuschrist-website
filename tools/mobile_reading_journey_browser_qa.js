const { chromium } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const out = path.join(root, '.qa-artifacts/mobile-reading-journey');
fs.mkdirSync(out, {recursive:true});
const server = http.createServer((req,res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(root + path.sep)) {res.writeHead(403); return res.end();}
  fs.readFile(file,(err,data) => {if(err){res.writeHead(404);return res.end();}
    const ext=path.extname(file);
    res.setHeader('Content-Type', ({'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.json':'application/json'})[ext] || 'application/octet-stream');
    res.end(data);
  });
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({headless:true});
  const results=[];
  try {
    for (const width of [320,360,390,430,700,701,1280]) {
      for (const scale of [1,2]) {
        const page=await browser.newPage({viewport:{width,height:1000}});
        await page.goto('http://127.0.0.1:'+server.address().port+'/answers/what-happens-after-death.html',{waitUntil:'networkidle'});
        if(scale===2) await page.evaluate(()=>document.documentElement.style.fontSize='200%');
        const picker=page.locator('details.fc-life-after-death-picker');
        const summary=picker.locator(':scope > summary');
        const nav=picker.locator('.fc-life-after-death-journey');
        assert.equal(await picker.count(),1);
        assert.equal(await picker.evaluate(e=>e.open),false,'The journey chooser must start closed');
        assert.equal(await nav.locator('a').count(),10);
        assert.equal(await nav.locator('a:visible').count(),0,'Closed chooser must not occupy the reading flow');
        const summaryHeight=(await summary.boundingBox()).height;
        assert(summaryHeight>=44,'Summary must retain a usable hit target');
        const summaryFont=await summary.evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
        assert(Math.abs(summaryFont-17*scale)<.1,'Summary must respect enlarged root text');
        await summary.scrollIntoViewIfNeeded();
        await picker.screenshot({path:path.join(out,width+'-'+scale+'x-closed.png')});
        await summary.click();
        assert.equal(await picker.evaluate(e=>e.open),true);
        const candidate=await page.evaluate(()=>{
          const nav=document.querySelector('.fc-life-after-death-picker .fc-life-after-death-journey');
          const s=getComputedStyle(nav);
          return {display:s.display,columns:s.gridTemplateColumns.split(' ').length,overflow:document.documentElement.scrollWidth>innerWidth,
            links:[...nav.querySelectorAll('a')].map(a=>{
              const r=a.getBoundingClientRect(),s=getComputedStyle(a);
              return {text:a.textContent,href:a.getAttribute('href'),target:!!document.querySelector(a.getAttribute('href')),
                x:r.x,y:r.y-nav.getBoundingClientRect().y,width:r.width,height:r.height,scrollWidth:a.scrollWidth,clientWidth:a.clientWidth,
                fontSize:parseFloat(s.fontSize),align:s.textAlign};
            })};
        });
        assert.equal(candidate.links.length,10);
        assert.equal(candidate.overflow,false);
        assert.equal(candidate.display,'grid');
        assert.equal(candidate.columns,width<=700?1:2);
        for(const a of candidate.links){assert(a.target);assert(a.height>=44);assert(a.scrollWidth<=a.clientWidth+1);assert.equal(a.align,'left');assert(Math.abs(a.fontSize-16*scale)<.1,'Links must respect enlarged root text');}
        if(width<=700){
          for(let i=0;i<10;i++){
            const a=candidate.links[i],first=candidate.links[0];
            assert(Math.abs(a.x-first.x)<1);assert(Math.abs(a.width-first.width)<1);
            if(i) assert(a.y+1>=candidate.links[i-1].y+candidate.links[i-1].height,'Editorial separator rows must not overlap');
          }
        }
        await picker.scrollIntoViewIfNeeded();
        await picker.screenshot({path:path.join(out,width+'-'+scale+'x-open.png')});
        // Actual keyboard input, not a pointer-focused state, proves the visible focus treatment.
        await summary.focus();await page.keyboard.press('Tab');
        const first=nav.locator('a').first();
        assert(await first.evaluate(e=>document.activeElement===e));
        const focus=await first.evaluate(a=>{const s=getComputedStyle(a);return {style:s.outlineStyle,width:s.outlineWidth,offset:s.outlineOffset};});
        assert.notEqual(focus.style,'none');assert(parseFloat(focus.width)>=2);
        await page.screenshot({path:path.join(out,width+'-'+scale+'x-focus.png')});
        for(const a of candidate.links){
          if(!await picker.evaluate(e=>e.open)) await summary.click();
          await nav.locator('a[href="'+a.href+'"]').click();
          assert.equal(new URL(page.url()).hash,a.href);
          assert.equal(await picker.evaluate(e=>e.open),false,'Selecting a teaching must close its chooser');
          assert(await page.locator(a.href).evaluate(e=>document.activeElement===e),'Selecting a teaching must focus its actual heading/section');
        }
        results.push({width,scale,summaryHeight,summaryFont,focus,...candidate});
        await page.close();
      }
    }
    fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(results,null,2));
    console.log('PASS: 14 closed/open phone, desktop and enlarged-text layouts, 140 exact destination choices, usable hit targets, keyboard focus, and no overflow');
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
