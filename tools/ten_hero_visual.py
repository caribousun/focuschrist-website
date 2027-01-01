import json,threading,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),H);threading.Thread(target=server.serve_forever,daemon=True).start();local=f"http://127.0.0.1:{server.server_port}"
out=Path('ten-hero-visual');out.mkdir(exist_ok=True);rows=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for w,h in [(1920,1000),(1366,848),(390,844)]:
  page=browser.new_page(viewport={'width':w,'height':h})
  page.goto(local+'/jesus-christ/parables/ten-virgins.html',wait_until='domcontentloaded');page.evaluate('document.fonts.ready');page.wait_for_timeout(600)
  a=page.locator('a[data-hero-record="ten-virgins"]');m=a.evaluate("""e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e,'::before');return {href:e.href,w:r.width,h:r.height,bg:s.backgroundImage,size:s.backgroundSize,position:s.backgroundPosition}}""")
  expect='ten-virgins-desktop-panorama-20261231.webp' if w>700 else 'ten-virgins-01-full.webp'
  target='ten-virgins-desktop-panorama-20261231.webp' if w>700 else 'ten-virgins-01-960.webp'
  page.screenshot(path=str(out/f'hero-{w}.jpg'),type='jpeg',quality=92)
  a.click();page.wait_for_timeout(500);dialog=page.locator('dialog[open]');imgs=dialog.locator('img').evaluate_all('es=>es.map(e=>e.currentSrc||e.src)') if dialog.count() else []
  page.screenshot(path=str(out/f'viewer-{w}.jpg'),type='jpeg',quality=90)
  row={'width':w,'metrics':m,'viewerImages':imgs,'pass':expect in m['href'] and target in m['bg'] and any(expect in i for i in imgs) and page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')};print(json.dumps(row),flush=True);rows.append(row)
  page.close()
 browser.close()
json.dump(rows,open(out/'results.json','w'),indent=2)
if not all(r['pass'] for r in rows):raise SystemExit(1)
