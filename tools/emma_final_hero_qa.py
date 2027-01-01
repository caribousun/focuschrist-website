import json,http.server,threading,time
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
local=f"http://127.0.0.1:{server.server_port}"
defs=[{"page":"/history/emma-hymns.html","desktop":"assets/page-art/emma-life/emma-hymns-hero-desktop-20261231.webp","mobile":"assets/page-art/emma-life/emma-hymns-hero-mobile-20261231.webp"},{"page":"/history/emma-winter-crossing.html","desktop":"assets/page-art/emma-life/emma-winter-crossing-hero-desktop-20261231.webp","mobile":"assets/page-art/emma-life/emma-winter-crossing-hero-mobile-20261231.webp"},{"page":"/history/emma-relief-society.html","desktop":"assets/page-art/emma-life/emma-relief-society-hero-desktop-20261231.webp","mobile":"assets/page-art/emma-life/emma-relief-society-hero-mobile-20261231.webp"},{"page":"/history/emma-last-testimony.html","desktop":"assets/page-art/emma-life/emma-last-testimony-hero-desktop-20261231.webp","mobile":"assets/page-art/emma-life/emma-last-testimony-hero-mobile-20261231.webp"}];rows=[];out=Path('emma-hero-receipt');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for x in defs:
  for w,h in [(1366,848),(390,844),(1920,1000)]:
   page=browser.new_page(viewport={'width':w,'height':h});row={'path':x['page'],'width':w}
   try:
    page.goto(local+x['page'],wait_until='domcontentloaded',timeout=30000);page.evaluate('document.fonts.ready')
    a=page.locator('#emma-companion-hero > a');img=a.locator('img');img.evaluate('i=>i.decode()');page.wait_for_timeout(500)
    row['image']=img.evaluate("e=>({src:e.currentSrc,nw:e.naturalWidth,nh:e.naturalHeight,r:e.getBoundingClientRect().toJSON()})")
    row['hero']=a.evaluate("e=>({rect:e.getBoundingClientRect().toJSON(),after:getComputedStyle(e,'::after').backgroundImage})")
    row['pass']=((x['mobile'] if w<700 else x['desktop']) in row['image']['src']) and row['image']['nw']>0 and row['hero']['rect']['height']>200
    page.screenshot(path=str(out/(x['page'].split('/')[-1]+f'-{w}.png')))
    row['opening']=page.evaluate("""()=>{let e=document.querySelector('main > section');let r=e.getBoundingClientRect();let h=e.querySelector('h1');return {width:r.width,viewport:document.documentElement.clientWidth,image:getComputedStyle(e).backgroundImage,titleWidth:h?.getBoundingClientRect().width,openingWidth:e.querySelector('.fc-life-opening').getBoundingClientRect().width}}""")
    row['pass']=row['pass'] and abs(row['opening']['width']-row['opening']['viewport'])<3 and 'url(' in row['opening']['image'] and row['opening']['openingWidth']<=860.1
    row['retained']=page.locator('#fc-opening-retained').evaluate("""e=>{let r=e.getBoundingClientRect();let a=e.querySelector('a.fc-button--primary');return {left:r.left,right:innerWidth-r.right,width:r.width,primary:a?getComputedStyle(a).color:null,background:getComputedStyle(e).backgroundImage}}""")
    row['pass']=row['pass'] and abs(row['retained']['left']-row['retained']['right'])<3 and min(row['retained']['left'],row['retained']['right'])>=15 and row['retained']['primary']=='rgb(39, 32, 25)'
    page.locator('main > section').first.evaluate("e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY-65)");page.wait_for_timeout(350);page.screenshot(path=str(out/(x['page'].split('/')[-1]+f'-{w}-opening.png')))
    a.click(timeout=10000);page.wait_for_timeout(500)
    row['dialog']=page.locator('dialog[open]').count()
    row['pass']=row['pass'] and row['dialog']>0
    if row['dialog']:
     page.keyboard.press('Escape');page.wait_for_timeout(200)
     row['closed']=page.locator('dialog[open]').count()==0;row['focus']=a.evaluate('e=>document.activeElement===e');row['pass']=row['pass'] and row['closed'] and row['focus']
    row['overflow']=page.evaluate('document.documentElement.scrollWidth>innerWidth+1');row['pass']=row['pass'] and not row['overflow']
    row['headings']=page.locator('main section>h2,main section>.fc-life-reading>h2').evaluate_all('(es)=>es.filter(e=>e.getClientRects().length).map(e=>({text:e.innerText,align:getComputedStyle(e).textAlign}))')
    row['pass']=row['pass'] and len(row['headings'])>0 and all(x['align']=='center' for x in row['headings'])
   except Exception as e:row['pass']=False;row['error']=repr(e)
   print(json.dumps(row),flush=True);rows.append(row);page.close()
 browser.close()
json.dump(rows,open(out/'results.json','w'),indent=2)
if not all(r['pass'] for r in rows):raise SystemExit(1)
