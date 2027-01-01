import json,sys,time,http.server,threading,re
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),H);threading.Thread(target=server.serve_forever,daemon=True).start();local=f"http://127.0.0.1:{server.server_port}"
groups=json.loads("{\"/answers/who-was-joseph-smith.html\":[{\"selector\":\"#smith-family\",\"asset\":\"assets/page-art/presentation-study-bg/smith-family-bg-20261231.webp\",\"label\":\"smith-family\"},{\"selector\":\"#hale-family\",\"asset\":\"assets/page-art/presentation-study-bg/hale-family-bg-20261231.webp\",\"label\":\"hale-family\"},{\"selector\":\"#joseph-emma-children\",\"asset\":\"assets/page-art/presentation-study-bg/joseph-emma-children-bg-20261231.webp\",\"label\":\"joseph-emma-children\"},{\"selector\":\"#life-remembrance\",\"asset\":\"assets/page-art/presentation-study-bg/life-remembrance-bg-20261231.webp\",\"label\":\"life-remembrance\"},{\"selector\":\"#joseph-family-records\",\"asset\":\"assets/page-art/presentation-study-bg/joseph-family-records-bg-20261231.webp\",\"label\":\"joseph-family-records\"}],\"/timelines/life-of-christ-journey-map.html\":[{\"selector\":\"#map-reading-guide\",\"asset\":\"assets/page-art/presentation-study-bg/map-reading-guide-bg-20261231.webp\",\"label\":\"map-reading-guide\"},{\"selector\":\"#map-americas-location\",\"asset\":\"assets/page-art/presentation-study-bg/map-americas-location-bg-20261231.webp\",\"label\":\"map-americas-location\"},{\"selector\":\"#map-sources-certainty\",\"asset\":\"assets/page-art/presentation-study-bg/map-sources-certainty-bg-20261231.webp\",\"label\":\"map-sources-certainty\"}],\"/ask.html\":[{\"selector\":\"#chatBox > .ask-welcome\",\"asset\":\"assets/page-art/presentation-study-bg/chatBox-bg-20261231.webp\",\"label\":\"chatBox\"}],\"/watch.html\":[{\"selector\":\"#watch-path-visual-watch\",\"asset\":\"assets/page-art/presentation-study-bg/watch-path-visual-watch-bg-20261231.webp\",\"label\":\"watch-path-visual-watch\"},{\"selector\":\"#watch-path-visual-study\",\"asset\":\"assets/page-art/presentation-study-bg/watch-path-visual-study-bg-20261231.webp\",\"label\":\"watch-path-visual-study\"},{\"selector\":\"#watch-path-visual-continue\",\"asset\":\"assets/page-art/presentation-study-bg/watch-path-visual-continue-bg-20261231.webp\",\"label\":\"watch-path-visual-continue\"}],\"/answers/grief-and-faith.html\":[{\"selector\":\"#grief-practice-steps\",\"asset\":\"assets/page-art/presentation-study-bg/grief-practice-steps-bg-20261231.webp\",\"label\":\"grief-practice-steps\"}],\"/missionary.html\":[{\"selector\":\".fc-mission-reflection\",\"label\":\".fc-mission-reflection\",\"asset\":null}],\"/answers.html\":[{\"selector\":\"#connected-study .fc-study-grid>article\",\"label\":\"#connected-study .fc-study-grid>article\",\"asset\":null}],\"/be-still-and-know.html\":[{\"selector\":\".bsk-journey-ribbon\",\"label\":\".bsk-journey-ribbon\",\"asset\":null},{\"selector\":\".bsk-sources-grid>div\",\"label\":\".bsk-sources-grid>div\",\"asset\":null}],\"/spiritual-whirlwinds.html\":[{\"selector\":\".bsk-journey-ribbon\",\"label\":\".bsk-journey-ribbon\",\"asset\":null},{\"selector\":\".bsk-sources-grid>div\",\"label\":\".bsk-sources-grid>div\",\"asset\":null}],\"/history/joseph-millett.html\":[{\"selector\":\"#picture-millett-going-west .fc-life-figure-caption\",\"label\":\"#picture-millett-going-west .fc-life-figure-caption\",\"asset\":null},{\"selector\":\"#picture-millett-given-gladly .fc-life-figure-caption\",\"label\":\"#picture-millett-given-gladly .fc-life-figure-caption\",\"asset\":null}]}");lane=int(sys.argv[1]);rows=[];out=Path('wave2-receipt');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for path in sorted(groups)[lane-1::5]:
  for w,h in [(1366,848),(390,844)]:
   page=browser.new_page(viewport={'width':w,'height':h})
   page.goto(local+path,wait_until='domcontentloaded',timeout=25000);page.evaluate('document.fonts.ready');page.wait_for_timeout(350)
   for d in groups[path]:
    xs=page.locator(d['selector']);n=xs.count()
    if n==0:rows.append({'path':path,'width':w,'selector':d['selector'],'pass':False,'reason':'missing'});continue
    for j in range(n):
     a=xs.nth(j);row={'path':path,'width':w,'label':d['label'],'index':j}
     try:
      a.scroll_into_view_if_needed(timeout=10000);a.evaluate("e=>window.scrollTo(0,Math.max(0,e.getBoundingClientRect().top+scrollY-100))");page.wait_for_timeout(300)
      row['style']=a.evaluate("""e=>{let c=getComputedStyle(e),r=e.getBoundingClientRect();return {image:c.backgroundImage,color:c.backgroundColor,text:c.color,w:r.width,h:r.height}}""")
      row['pass']=row['style']['w']>0 and row['style']['h']>0
      if d['asset']:
       row['pass']=row['pass'] and d['asset'] in row['style']['image']
       row['decoded']=page.evaluate("""async url=>{let i=new Image();i.src=url;await i.decode();return i.naturalWidth}""",'/'+d['asset']);row['pass']=row['pass'] and row['decoded']>0
      row['overflow']=page.evaluate('document.documentElement.scrollWidth>innerWidth+1');row['pass']=row['pass'] and not row['overflow']
      f=re.sub(r'[^a-zA-Z0-9-]+','_',path+'-'+d['label']+f'-{w}-{j}')
      page.screenshot(path=str(out/(f+'.png')))
     except Exception as e:row['pass']=False;row['error']=repr(e)
     rows.append(row);print(json.dumps(row),flush=True)
   page.close()
 browser.close()
json.dump(rows,open(out/'results.json','w'),indent=2)
if not all(r['pass'] for r in rows):raise SystemExit(1)
