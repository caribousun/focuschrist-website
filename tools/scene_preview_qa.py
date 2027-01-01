import json,os,http.server,threading,time
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
local=f"http://127.0.0.1:{server.server_port}"
defs=[{"file":"emma-winter-road-20261231.webp","path":"assets/page-art/church-history/bg/emma-winter-road-20261231.webp","page":"/history/emma-winter-crossing.html","pageTitle":"The Winter Crossing: Emma Leads Her Children to Quincy","anchor":"crossing-separated","category":"Church History","title":"Winter road - Study background","alt":"A snow-covered rural road and split-rail fence under a cold winter sky.","old":"/assets/page-art/church-history/bg/journey-prairie-trail.webp","variable":"--ha-section"},{"file":"emma-winter-mississippi-20261231.webp","path":"assets/page-art/church-history/bg/emma-winter-mississippi-20261231.webp","page":"/history/emma-winter-crossing.html","pageTitle":"The Winter Crossing: Emma Leads Her Children to Quincy","anchor":"crossing-ice","category":"Church History","title":"Frozen river - Study background","alt":"A broad, partly frozen river with snowy banks and bare cottonwood trees.","old":"/assets/page-art/church-history/bg/journey-nauvoo-riverbank.webp","variable":"--ha-section"},{"file":"children-ancient-stone-courtyard-20261231.webp","path":"assets/page-art/art-study/bg/children-ancient-stone-courtyard-20261231.webp","page":"/art-study/suffer-the-little-children.html","pageTitle":"Suffer the Little Children","anchor":"children-temple-praise-20261004-study","category":"Art & Study","title":"Ancient stone courtyard - Study background","alt":"Ancient stone steps, olive trees, and a sunlit stone courtyard in a Judean-style setting.","old":"/assets/watch/journey/jerusalem-path.webp","variable":"--art-study-scene"}]
Path('scene-receipt').mkdir(exist_ok=True);rows=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for d in defs:
  for w,h in [(1366,848),(390,844)]:
   page=browser.new_page(viewport={'width':w,'height':h});row={'page':d['page'],'anchor':d['anchor'],'width':w}
   try:
    page.goto(local+d['page'],wait_until='domcontentloaded',timeout=30000)
    loc=page.locator('#'+d['anchor']);loc.scroll_into_view_if_needed(timeout=10000)
    page.evaluate("e=>e.scrollIntoView({block:'start'})",loc.element_handle());page.wait_for_timeout(1000)
    row['scene']=loc.evaluate("(e,v)=>getComputedStyle(e).getPropertyValue(v)",d['variable'])
    row['asset_loaded']=page.evaluate("""async url=>{let i=new Image();i.src=url;await i.decode();return i.naturalWidth===1672 && i.naturalHeight===941}""",'/'+d['path'])
    row['overflow']=page.evaluate('document.documentElement.scrollWidth>innerWidth+1')
    row['pass']=d['path'] in row['scene'] and row['asset_loaded'] and not row['overflow']
    page.screenshot(path=f"scene-receipt/{d['anchor']}-{w}.png")
   except Exception as e:row['pass']=False;row['error']=repr(e)
   print(json.dumps(row),flush=True);rows.append(row);page.close()
 browser.close()
json.dump(rows,open('scene-receipt/results.json','w'),indent=2)
if not all(r['pass'] for r in rows):raise SystemExit(1)
