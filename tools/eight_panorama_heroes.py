import json,sys,threading,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),H);threading.Thread(target=server.serve_forever,daemon=True).start();local=f"http://127.0.0.1:{server.server_port}"
out=Path('hero-eight-visual');out.mkdir(exist_ok=True);rows=[];specs=json.loads("[{\"slug\":\"ten-virgins\",\"full\":\"/assets/page-art/jesus-journey/ten-virgins-01-full.webp\",\"desktop\":\"/assets/page-art/jesus-journey/ten-virgins-desktop-panorama-20261231.webp\",\"mobile\":\"/assets/page-art/jesus-journey/ten-virgins-01-960.webp\"},{\"slug\":\"talents\",\"full\":\"/assets/page-art/jesus-journey/talents-01-full.webp\",\"desktop\":\"/assets/page-art/jesus-journey/talents-desktop-panorama-20261231.webp\",\"mobile\":\"/assets/page-art/jesus-journey/talents-01-960.webp\"},{\"slug\":\"blind-guides\",\"full\":\"/assets/page-art/jesus-journey/blind-guides-01-full.webp\",\"desktop\":\"/assets/page-art/jesus-journey/blind-guides-desktop-panorama-20261231.webp\",\"mobile\":\"/assets/page-art/jesus-journey/blind-guides-01-960.webp\"},{\"slug\":\"divided-house\",\"full\":\"/assets/page-art/jesus-journey/divided-house-01-full.webp\",\"desktop\":\"/assets/page-art/jesus-journey/divided-house-desktop-panorama-20261231.webp\",\"mobile\":\"/assets/page-art/jesus-journey/divided-house-01-960.webp\"},{\"slug\":\"hearing\",\"full\":\"/assets/page-art/jesus-journey/collection-hearing-01-full.webp\",\"desktop\":\"/assets/page-art/jesus-journey/hearing-desktop-panorama-20261231.webp\",\"mobile\":\"/assets/page-art/jesus-journey/collection-hearing-01-960.webp\"},{\"slug\":\"king-war\",\"full\":\"/assets/page-art/jesus-journey/king-war-01-full.webp\",\"desktop\":\"/assets/page-art/jesus-journey/king-war-desktop-panorama-20261231.webp\",\"mobile\":\"/assets/page-art/jesus-journey/king-war-01-960.webp\"},{\"slug\":\"laborers-vineyard\",\"full\":\"/assets/page-art/jesus-journey/laborers-vineyard-01-full.webp\",\"desktop\":\"/assets/page-art/jesus-journey/laborers-vineyard-desktop-panorama-20261231.webp\",\"mobile\":\"/assets/page-art/jesus-journey/laborers-vineyard-01-960.webp\"},{\"slug\":\"faithful-servant\",\"full\":\"/assets/page-art/jesus-journey/faithful-servant-01-full.webp\",\"desktop\":\"/assets/page-art/jesus-journey/faithful-servant-desktop-panorama-20261231.webp\",\"mobile\":\"/assets/page-art/jesus-journey/faithful-servant-01-960.webp\"}]");lane=int(sys.argv[1])
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for d in specs[lane-1::4]:
  for w,h in [(1920,1000),(1366,848),(390,844)]:
   page=browser.new_page(viewport={'width':w,'height':h});slug=d['slug']
   page.goto(local+'/jesus-christ/parables/'+slug+'.html',wait_until='domcontentloaded');page.evaluate('document.fonts.ready');page.wait_for_timeout(450)
   a=page.locator('a[data-hero-record="'+slug+'"]');m=a.evaluate("""e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e,'::before');return {href:e.href,w:r.width,h:r.height,bg:s.backgroundImage,size:s.backgroundSize,position:s.backgroundPosition}}""")
   expect=d['desktop'] if w>700 else d['full'];target=d['desktop'] if w>700 else d['mobile']
   page.screenshot(path=str(out/f'{slug}-hero-{w}.jpg'),type='jpeg',quality=92)
   a.click();page.wait_for_timeout(400);dialog=page.locator('dialog[open]');imgs=dialog.locator('img').evaluate_all('es=>es.map(e=>e.currentSrc||e.src)') if dialog.count() else []
   page.screenshot(path=str(out/f'{slug}-viewer-{w}.jpg'),type='jpeg',quality=90)
   row={'slug':slug,'width':w,'metrics':m,'viewerImages':imgs,'pass':expect in m['href'] and target in m['bg'] and any(expect in i for i in imgs) and page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')};print(json.dumps(row),flush=True);rows.append(row)
   page.close()
 browser.close()
json.dump(rows,open(out/'results.json','w'),indent=2)
if not all(r['pass'] for r in rows):raise SystemExit(1)
