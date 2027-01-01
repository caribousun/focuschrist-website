import json,sys,time,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
local=f"http://127.0.0.1:{server.server_port}"
paths=["/answers/stand-forever.html","/answers/prayer-and-personal-revelation.html","/answers/grief-and-faith.html","/jesus-christ/parables/ten-virgins.html","/jesus-christ/parables/talents.html","/jesus-christ/parables/blind-guides.html","/jesus-christ/parables/divided-house.html","/jesus-christ/parables/hearing.html","/jesus-christ/parables/king-war.html","/jesus-christ/parables/laborers-vineyard.html","/jesus-christ/parables/strong-man.html","/jesus-christ/parables/sower.html","/answers/why-families-are-important.html"]
lane=int(sys.argv[1]);rows=[];Path('targeted-receipt').mkdir(exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for path in paths[lane-1::3]:
  for w,h in [(1366,848),(390,844)]:
   page=browser.new_page(viewport={'width':w,'height':h});row={'path':path,'width':w}
   try:
    page.goto(local+path,wait_until='domcontentloaded',timeout=25000)
    page.evaluate("document.fonts.ready");page.wait_for_timeout(500)
    if path.endswith('stand-forever.html'):
     loc=page.locator('ol.fc-audit-steps')
     row['metrics']=loc.evaluate("""e=>[...e.children].map(a=>{let b=getComputedStyle(a,'::before'),r=a.querySelector('strong').getBoundingClientRect(),ar=a.getBoundingClientRect();return {left:r.x-ar.x,badgeEnd:parseFloat(b.left)+parseFloat(b.width)}})""")
     row['pass']=len(row['metrics'])==6 and all(x['left']>x['badgeEnd']+3 for x in row['metrics'])
    elif path.endswith('prayer-and-personal-revelation.html') or path.endswith('why-families-are-important.html'):
     if path.endswith('prayer-and-personal-revelation.html'):sels=['figure[data-topic-art="prayer-private-room"] figcaption h3 + p > a.fc-inline-scripture']
     else:sels=['figure[data-topic-art="families-shared-responsibility"] figcaption h3 + p > a.fc-inline-scripture','figure[data-exclusive-artwork="christ-winter-laughter"] figcaption p:nth-of-type(4) > a.fc-inline-scripture']
     row['metrics']=[]
     for si,sel in enumerate(sels):
      a=page.locator(sel);a.scroll_into_view_if_needed()
      row['metrics'].append(a.evaluate("""e=>({label:e.innerText,display:getComputedStyle(e).display,radius:getComputedStyle(e).borderRadius,source:e.href})"""))
      page.screenshot(path='targeted-receipt/'+path.split('/')[-1]+f'-{w}-{si}.png')
     loc=page.locator(sels[0])
     row['pass']=all(x['display']=='inline' and x['radius']=='0px' for x in row['metrics'])
    elif path.endswith('grief-and-faith.html'):
     loc=page.locator('figure.grief-feature > a > img').first
     row['cold']=page.evaluate('document.documentElement.scrollHeight')
     row['ratios']=page.locator('figure.grief-feature > a > img').evaluate_all('(es)=>es.map(e=>({h:e.height,w:e.width,aspect:getComputedStyle(e).aspectRatio,attr:e.getAttribute("height")}))')
     page.evaluate("""async()=>{let a=[...document.querySelectorAll('figure.grief-feature > a > img')];a.forEach(i=>i.loading='eager');await Promise.allSettled(a.map(i=>i.decode()))}""")
     row['warm']=page.evaluate('document.documentElement.scrollHeight')
     row['decoded']=page.locator('figure.grief-feature > a > img').evaluate_all('(es)=>es.filter(i=>i.naturalWidth>0).length')
     row['pass']=len(row['ratios'])==44 and all(x['w']>0 and x['h']>0 and 'auto' in x['aspect'] and '/' in x['aspect'] for x in row['ratios']) and row['decoded']==44 and abs(row['warm']-row['cold'])<400
    else:
     loc=page.locator('.fc-visual-hero.fc-topic-unique-hero')
     row.update(loc.evaluate("""e=>{let cs=getComputedStyle(e,'::before'),r=e.getBoundingClientRect();return {size:cs.backgroundSize,position:cs.backgroundPosition,width:r.width,height:r.height,url:cs.backgroundImage}}"""))
     slug=path.split('/')[-1].split('.')[0]; row['pass']=row['width']>0 and row['height']>0
     if slug=='sower' and w==1366:row['pass']=row['pass'] and '82%' in row['position']
     elif slug=='strong-man' and w==390:row['pass']=row['pass'] and row['position'].startswith('0%')
     elif w==390 and slug not in ['sower','strong-man']:row['pass']=row['pass'] and row['size']=='contain' and abs(row['height']-w*2/3)<3
    loc.scroll_into_view_if_needed();page.wait_for_timeout(500)
    page.screenshot(path='targeted-receipt/'+path.split('/')[-1]+f'-{w}.png')
    row['overflow']=page.evaluate('document.documentElement.scrollWidth>innerWidth+1');row['pass']=row['pass'] and not row['overflow']
   except Exception as e:row['pass']=False;row['error']=repr(e)
   print(json.dumps(row),flush=True);rows.append(row);page.close()
 browser.close()
json.dump(rows,open('targeted-receipt/results.json','w'),indent=2)
if not all(r['pass'] for r in rows):sys.exit(1)
