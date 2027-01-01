import json,http.server,threading,time
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),H);threading.Thread(target=server.serve_forever,daemon=True).start();local=f"http://127.0.0.1:{server.server_port}"
out=Path('emma-heading-receipt');out.mkdir(exist_ok=True);rows=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for w,h in [(1366,848),(390,844),(1920,1000)]:
  page=browser.new_page(viewport={'width':w,'height':h})
  page.goto(local+'/history/emma-hale-smith.html',wait_until='domcontentloaded',timeout=25000);page.evaluate('document.fonts.ready')
  loc=page.locator('main section.fc-integrated-story-part>h3,main section>h2,main section>.fc-life-reading>h2')
  row={'width':w,'headings':loc.evaluate_all('(es)=>es.filter(e=>e.getClientRects().length).map(e=>({title:e.innerText,align:getComputedStyle(e).textAlign}))')}
  row['overflow']=page.evaluate('document.documentElement.scrollWidth>innerWidth+1');row['pass']=len(row['headings'])>=22 and all(x['align']=='center' for x in row['headings']) and not row['overflow']
  for anchor in ['emma-pen-family','elect-lady-pen','elect-lady-right-person','emma-songs-separation','hymns-charge']:
   el=page.locator('#'+anchor);el.evaluate("e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY-100)");page.wait_for_timeout(450);page.screenshot(path=str(out/f'{anchor}-{w}.png'))
  print(json.dumps(row),flush=True);rows.append(row);page.close()
 browser.close()
json.dump(rows,open(out/'results.json','w'),indent=2)
if not all(r['pass'] for r in rows):raise SystemExit(1)
