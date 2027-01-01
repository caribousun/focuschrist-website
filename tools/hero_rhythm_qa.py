import json,http.server,threading,time
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
local=f"http://127.0.0.1:{server.server_port}"
routes=["ten-virgins","talents","blind-guides","divided-house","hearing","king-war","laborers-vineyard"];rows=[];Path('hero-rhythm').mkdir(exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for r in routes:
  page=browser.new_page(viewport={'width':390,'height':844})
  page.goto(local+'/jesus-christ/parables/'+r+'.html',wait_until='domcontentloaded',timeout=25000);page.evaluate('document.fonts.ready');page.wait_for_timeout(750)
  m=page.evaluate("""()=>{let e=document.querySelector('.fc-topic-opening'),a=e.querySelector('.fc-unified-continue'),intro=e.querySelector('[data-unified-opening]'),hero=e.querySelector('.fc-visual-hero'),ps=[...intro.querySelectorAll('p,h1')].filter(x=>x.getBoundingClientRect().height>0),last=Math.max(...ps.map(p=>p.getBoundingClientRect().bottom));return {heroHeight:hero.getBoundingClientRect().height,ctaY:a.getBoundingClientRect().top,copyBottom:last,gap:a.getBoundingClientRect().top-last,overflow:document.documentElement.scrollWidth>innerWidth,position:getComputedStyle(hero,'::before').backgroundSize,headerMin:getComputedStyle(e).minHeight,introMin:getComputedStyle(intro).minHeight}}""")
  m['route']=r;m['pass']=abs(m['heroHeight']-260)<4 and 12<=m['gap']<=65 and not m['overflow'] and m['position']=='contain'
  page.screenshot(path=f'hero-rhythm/{r}.png');print(json.dumps(m),flush=True);rows.append(m);page.close()
 browser.close()
json.dump(rows,open('hero-rhythm/results.json','w'),indent=2)
if not all(r['pass'] for r in rows):raise SystemExit(1)
