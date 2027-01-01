import json,threading,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();local=f'http://127.0.0.1:{server.server_port}';out=Path('emma-r22-targeted');out.mkdir(exist_ok=True);rows=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
 for w,h in [(390,844),(1366,848),(1920,1000)]:
  page=browser.new_page(viewport={'width':w,'height':h});page.goto(local+'/history/emma-hale-smith.html',wait_until='domcontentloaded');page.evaluate('document.fonts.ready');page.wait_for_timeout(400)
  hero=page.locator('.fc-visual-hero').first;hm=hero.evaluate("e=>{let i=e.querySelector('img'),r=e.getBoundingClientRect();return {src:i.currentSrc,href:e.href,natural:[i.naturalWidth,i.naturalHeight],rect:[r.width,r.height],fit:getComputedStyle(i).objectFit}}");expect='joseph-emma-harmony-mobile-20261231.webp' if w==390 else 'joseph-emma-harmony-1400.webp';rows.append({'width':w,'kind':'hero-responsive','metrics':hm,'pass':expect in hm['src'] and expect in hm['href'] and hm['natural'][0]>0});page.screenshot(path=str(out/f'emma-hero-{w}.jpg'),type='jpeg',quality=92);hero.click();page.wait_for_timeout(300);page.screenshot(path=str(out/f'emma-hero-viewer-{w}.jpg'),type='jpeg',quality=92);page.keyboard.press('Escape');page.wait_for_timeout(180)
  if w==390:
   opening=page.locator('main>.fc-life-opening').first
   mg=opening.evaluate("e=>{let a=e.querySelector('.fc-unified-continue'),r=a.getBoundingClientRect(),p=[...e.querySelectorAll('p')].filter(x=>x.getBoundingClientRect().height>0).pop();return {gap:r.top-p.getBoundingClientRect().bottom,button_top:r.top}}");rows.append({'width':w,'kind':'mobile-intro-gap','metrics':mg,'pass':mg['gap']>=8 and mg['gap']<=45});page.screenshot(path=str(out/'emma-intro-gap-390.jpg'),type='jpeg',quality=90)
   for sel,asset in [('#emma-reading-moment-08','emma-hymn-reading-mobile-bg-20261231.webp'),('#print-emma','emma-print-companion-mobile-bg-20261231.webp')]:
    z=page.locator(sel).first; bg=z.evaluate("e=>[getComputedStyle(e).backgroundImage,getComputedStyle(e,'::before').backgroundImage,getComputedStyle(e,'::after').backgroundImage]");rows.append({'width':w,'kind':'mobile-scene','selector':sel,'metrics':bg,'pass':any(asset in q for q in bg)})
  major=page.locator('main>section').evaluate_all("es=>es.filter(e=>e.id&&e.getBoundingClientRect().width>0).map(e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e); return {id:e.id,left:r.left,right:innerWidth-r.right,w:r.width,border:s.borderTopWidth,radius:s.borderRadius}})")
  first=major[0];aligned=all(abs(e['left']-first['left'])<=2 and abs(e['right']-first['right'])<=2 for e in major);rows.append({'width':w,'kind':'borders','metrics':major,'pass':aligned})
  ids=['#emma-source-translation','#emma-source-hymns','#emma-source-crossing','#emma-source-relief','#emma-source-later','#picture-emma-h4','#picture-emma-journey-07','#picture-emma-journey-09','#emma-more-stories','#reflect','#emma-study-companion','#continue-study','#emma-source-biography','#emma-context-young-family','#emma-context-joseph-three','#emma-context-hymn-publication','#emma-context-frederick-alexander','#emma-context-relief-calling','#emma-reflect-unseen-work','#emma-reflect-concrete-help','#emma-reflect-history','#emma-first-meeting-details','#emma-translation-details','#print-emma']
  for sel in ids:
   e=page.locator(sel);row={'width':w,'selector':sel}
   try:
    e.scroll_into_view_if_needed();e.evaluate("e=>window.scrollTo(0,Math.max(0,e.getBoundingClientRect().top+scrollY-110))");page.wait_for_timeout(220)
    row['metrics']=e.evaluate("""e=>{let s=getComputedStyle(e),r=e.getBoundingClientRect(),isSource=e.classList.contains('fc-integrated-sources')||e.id==='emma-source-biography',links=isSource?[...e.querySelectorAll(e.id==='emma-source-biography'?'a':'li>a')].map(a=>{let b=a.getBoundingClientRect();return {text:a.innerText,box:[b.x,b.y,b.width,b.height],color:getComputedStyle(a).color}}):[],gapOK=true;for(let i=0;i<links.length;i++)for(let j=i+1;j<links.length;j++){let a=links[i].box,b=links[j].box;let dx=Math.max(b[0]-a[0]-a[2],a[0]-b[0]-b[2]),dy=Math.max(b[1]-a[1]-a[3],a[1]-b[1]-b[3]);if(dx<8&&dy<6)gapOK=false;}let cap=e.querySelector('figcaption');return {bg:s.backgroundImage,w:r.width,h:r.height,links,gapOK,caption:cap?{display:getComputedStyle(cap).display,rect:cap.getBoundingClientRect().height}:null}}""")
    m=row['metrics'];row['pass']='url(' in m['bg'] and m['w']>0 and m['h']>0 and m['gapOK'];row['overflow']=page.evaluate('document.documentElement.scrollWidth>innerWidth+1');row['pass']=row['pass'] and not row['overflow']
    page.screenshot(path=str(out/f'{sel[1:]}-{w}-top.jpg'),type='jpeg',quality=86)
    if m['h']>h*1.25:e.evaluate("e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY+e.getBoundingClientRect().height/2-200)");page.wait_for_timeout(200);page.screenshot(path=str(out/f'{sel[1:]}-{w}-mid.jpg'),type='jpeg',quality=86)
    if sel in ['#emma-first-meeting-details','#emma-translation-details','#print-emma']:
     e.locator('summary').click();page.wait_for_timeout(250);page.screenshot(path=str(out/f'{sel[1:]}-{w}-expanded.jpg'),type='jpeg',quality=86);e.locator('summary').click()
   except Exception as ex:row['pass']=False;row['error']=repr(ex)
   rows.append(row);print(json.dumps(row),flush=True)
  nexts=page.locator('.fc-refresh-sequence a').evaluate_all("es=>es.map(e=>({label:e.innerText,color:getComputedStyle(e).color,bg:getComputedStyle(e).backgroundImage}))");rows.append({'width':w,'kind':'Continue','metrics':nexts,'pass':len(nexts)==5 and all(v['color']=='rgb(39, 32, 25)' and 'linear-gradient' in v['bg'] for v in nexts)})
  a=page.locator('.fc-refresh-sequence a').first;a.evaluate("e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY-160)");page.wait_for_timeout(220);page.screenshot(path=str(out/f'exact-continue-{w}.jpg'),type='jpeg',quality=90);page.wait_for_timeout(450)
  rail=page.locator('#related-studies')
  rail.scroll_into_view_if_needed();rail.evaluate("e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY-110)");page.wait_for_timeout(230);page.screenshot(path=str(out/f'related-rail-{w}.jpg'),type='jpeg',quality=90)
  cards=rail.locator('.fc-study-secondary a .fc-study-card-copy').evaluate_all("es=>es.map(e=>({href:e.closest('a').getAttribute('href'),bg:getComputedStyle(e).backgroundImage}))")
  rows.append({'width':w,'kind':'recommendation-scenes','metrics':cards,'pass':len(cards)==2 and cards[0]['bg']!=cards[1]['bg'] and all('emma-rail-' in x['bg'] for x in cards)})
  ask=page.locator('#continue-study>p>a');ask.scroll_into_view_if_needed();a=ask.evaluate("e=>{let s=getComputedStyle(e),r=e.getBoundingClientRect(),p=e.closest('section').getBoundingClientRect();return {color:s.color,bg:s.backgroundImage,centerDelta:Math.abs(r.x+r.width/2-p.x-p.width/2)}}");rows.append({'width':w,'kind':'ask-cta','metrics':a,'pass':a['centerDelta']<=2 and a['color']=='rgb(255, 240, 218)'})
  page.goto(local+'/answers/settle-this-in-your-hearts.html',wait_until='domcontentloaded');page.wait_for_timeout(400)
  ctrls=page.locator('.fc-refresh-sequence>a');cc=ctrls.evaluate_all("es=>es.map(e=>{let r=e.getBoundingClientRect(),p=e.closest('section').getBoundingClientRect(),s=getComputedStyle(e);return {label:e.innerText,color:s.color,bg:s.backgroundImage,centerDelta:Math.abs(r.x+r.width/2-p.x-p.width/2)}})")
  rows.append({'width':w,'kind':'settle-continue','metrics':cc,'pass':len(cc)==6 and all(x['color']=='rgb(39, 32, 25)' and 'linear-gradient' in x['bg'] and x['centerDelta']<=2 for x in cc)})
  ks=page.locator('#settle-12-build-in-faith figcaption a[href*="kirtland-temple"]');kd=page.locator('#settle-13-liberty-prayer a[href*="kirtland-temple"]');rows.append({'width':w,'kind':'source-association','pass':ks.count()==1 and kd.count()==0,'label':ks.inner_text() if ks.count() else ''})
  headings=page.locator('main>section>section>figure>figcaption>h3').evaluate_all("es=>es.map(e=>({label:e.innerText,align:getComputedStyle(e).textAlign}))");rows.append({'width':w,'kind':'nested-headings','metrics':headings,'pass':len(headings)>0 and all(x['align']=='center' for x in headings)})
  for sel,asset in [('#official-sources','settle-source-study-bg-20261231.webp'),('#settle-13-liberty-prayer','settle-liberty-reading-bg-20261231.webp'),('#settle-13-liberty-prayer figure figcaption','settle-liberty-caption-bg-20261231.webp')]:
   z=page.locator(sel).first; bg=z.evaluate("e=>[getComputedStyle(e).backgroundImage,getComputedStyle(e,'::before').backgroundImage,getComputedStyle(e,'::after').backgroundImage]");rows.append({'width':w,'kind':'settle-actual-scene','selector':sel,'metrics':bg,'pass':any(asset in q for q in bg)})
  sources=page.locator('#official-sources').first;sources.scroll_into_view_if_needed();sources.evaluate("e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY-100)");page.wait_for_timeout(150);page.screenshot(path=str(out/f'settle-source-{w}.jpg'),type='jpeg',quality=88)
  hardship=page.locator('figure:has(img[src*="13-liberty-prayer"])').first;hardship.scroll_into_view_if_needed();hardship.evaluate("e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY+e.getBoundingClientRect().height*.45-110)");page.wait_for_timeout(150);page.screenshot(path=str(out/f'settle-hardship-{w}.jpg'),type='jpeg',quality=88)
  for i in range(ctrls.count()):
   el=ctrls.nth(i);el.evaluate("e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY-180)");page.wait_for_timeout(120);page.screenshot(path=str(out/f'settle-continue-{w}-{i}.jpg'),type='jpeg',quality=86)
  page.close()
 browser.close()
json.dump(rows,open(out/'results.json','w'),indent=2)
if not all(x['pass'] for x in rows):raise SystemExit(1)
