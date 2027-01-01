import argparse,json,threading,http.server,re
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--width',type=int,required=True);a=p.parse_args();w=a.width;h={390:844,1366:848,1920:1000}[w]
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{s.server_port}'
out=Path('targeted');out.mkdir();rows=[]
routes=["/watch.html","/answers/death-of-a-child.html","/answers/faith-in-jesus-christ-during-trials.html","/answers/melchizedek-priesthood-restoration.html","/answers/abrahamic-covenant.html","/answers/plan-of-salvation.html","/answers/divorce-and-faith.html","/art-study/the-good-shepherd.html","/art-study/the-living-christ.html","/come-follow-me-2026-12-21.html"]
with sync_playwright() as p:
 br=p.chromium.launch();pg=br.new_page(viewport={'width':w,'height':h})
 for route in routes:
  pg.goto(base+route,wait_until='domcontentloaded');pg.evaluate('document.fonts.ready');pg.wait_for_timeout(400)
  rules=pg.evaluate("""()=>[...document.querySelectorAll('style#fc-reading-scenes-20261231')].flatMap(s=>{const r=[];function f(rules){for(const x of rules){if(x.cssRules&&x.cssRules.length)f(x.cssRules);if(x.selectorText&&x.style.backgroundImage?.includes('reading-scene-refinements'))r.push({selector:x.selectorText,asset:x.style.backgroundImage.match(/reading-scene-refinements\\/([^"')]+)/)?.[1]})}}f(s.sheet.cssRules);return r})""")
  for e in rules:
   loc=pg.locator(e['selector']);row={'route':route,'width':w,**e,'matches':loc.count(),'status':'FAIL'}
   try:
    assert loc.count()==1,(e,loc.count())
    l=loc.first;l.scroll_into_view_if_needed();pg.wait_for_timeout(150)
    m=l.evaluate("e=>({image:getComputedStyle(e).backgroundImage,rect:e.getBoundingClientRect().toJSON(),color:getComputedStyle(e).color,border:getComputedStyle(e).border})")
    assert e['asset'] in m['image'] and m['rect']['width']>120 and m['rect']['height']>35,m
    name=e['asset'].split('.')[0];pg.screenshot(path=str(out/f'{name}-top.jpg'));row.update(status='PASS',native=m)
   except Exception as ex:row['error']=repr(ex);pg.screenshot(path=str(out/f'FAIL-{len(rows)}.jpg'))
   rows.append(row)
 (out/'results.json').write_text(json.dumps({'candidate':'6f465c12bd64d13fe2e76f2c71b9bde616c94f4e','width':w,'rows':rows},indent=2))
 assert len(rows)==45,(len(rows),[x for x in rows if x['status']!='PASS'])
 assert all(x['status']=='PASS' for x in rows),[(x['route'],x['asset'],x.get('error')) for x in rows if x['status']!='PASS']
