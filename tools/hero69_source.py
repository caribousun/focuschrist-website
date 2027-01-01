import json,threading,http.server,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{s.server_port}'
routes=json.loads(Path('tools/hero69-routes.json').read_text());lane=int(sys.argv[1]);out=Path('source-layout-visual');out.mkdir(exist_ok=True);rows=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
 for route in routes[lane-1::18]:
  for w,h in [(390,844),(1366,848),(1920,1000)]:
   pg=browser.new_page(viewport={'width':w,'height':h});pg.goto(base+route,wait_until='domcontentloaded');pg.wait_for_timeout(350);z=pg.locator('#sources .jj-source-list').first
   if w==390:
    hero=pg.locator('a.fc-visual-hero[data-hero-record]').first
    if hero.count():
     mm=hero.evaluate("""e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e,'::before'),op=e.closest('.fc-topic-opening'),ct=op?.querySelector('.fc-unified-continue,.fc-scroll-cue'),pp=[...(op?.querySelectorAll('.fc-topic-subtitle,.fc-page-intro-copy,.lede,p')||[])].filter(x=>x.getBoundingClientRect().height>0&&ct&&x.getBoundingClientRect().bottom<=ct.getBoundingClientRect().top);let last=pp.sort((x,y)=>y.getBoundingClientRect().bottom-x.getBoundingClientRect().bottom)[0];return {w:r.width,h:r.height,size:s.backgroundSize,ctaGap:ct&&last?ct.getBoundingClientRect().top-last.getBoundingClientRect().bottom:null}}""")
     ok=mm['size']=='contain' and (mm['ctaGap'] is None or mm['ctaGap']<=45)
     pg.screenshot(path=str(out/(route.replace('/','_')+'-hero-mobile.jpg')),type='jpeg',quality=88);rows.append({'route':route,'width':w,'kind':'mobile-composition','metrics':mm,'pass':ok})
   if z.count():
    z.evaluate("e=>window.scrollTo(0,e.getBoundingClientRect().top+scrollY-140)");pg.wait_for_timeout(200)
    m=z.evaluate("""e=>{let r=e.getBoundingClientRect(),p=[...e.querySelectorAll('li>a')].map(a=>{let t=a.getBoundingClientRect(),l=a.parentElement.getBoundingClientRect(),s=getComputedStyle(a);return {label:a.innerText,box:[t.x,t.y,t.width,t.height],wrapper:[l.x,l.y,l.width,l.height],color:s.color,bg:s.backgroundImage,after:getComputedStyle(a,'::after').content}});return {count:p.length,flex:getComputedStyle(e).display,links:p,box:[r.x,r.y,r.width,r.height]}}""")
    pass_=m['count']>0 and m['flex']=='flex' and all(v['color']=='rgb(255, 240, 218)' and v['after']=='none' and v['wrapper'][2]<=v['box'][2]+3 and v['wrapper'][3]<=v['box'][3]+3 for v in m['links'])
    pg.screenshot(path=str(out/(route.replace('/','_')+'-'+str(w)+'.jpg')),type='jpeg',quality=85);rows.append({'route':route,'width':w,'metrics':m,'pass':pass_})
   else:rows.append({'route':route,'width':w,'pass':False,'reason':'missing exact source wrapper'})
   pg.close()
 browser.close()
json.dump(rows,open(out/'results.json','w'),indent=2)
if not all(x['pass'] for x in rows):raise SystemExit(1)
