import argparse,threading,http.server,subprocess,json,urllib.parse,xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--lane',type=int,required=True);p.add_argument('--lanes',type=int,default=23);p.add_argument('--candidate',required=True);p.add_argument('--out',type=Path,default=Path('hero-source-functional'));a=p.parse_args();a.out.mkdir(exist_ok=True,parents=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{s.server_port}'
paths=[urllib.parse.urlparse(x.text).path for x in ET.parse('sitemap.xml').getroot().iter() if x.tag.endswith('}loc') and '/jesus-christ/parables/' in x.text and x.text.endswith('.html')]
rows=[]
with sync_playwright() as pw:
 br=pw.chromium.launch()
 for route in paths[a.lane-1::a.lanes]:
  for w,h in [(390,844),(1366,848),(1920,1000)]:
   context=br.new_context(viewport={'width':w,'height':h});context.route('https://www.churchofjesuschrist.org/**',lambda r:r.fulfill(status=200,body='controlled exact external source destination',content_type='text/plain'));pg=context.new_page();pg.goto(base+route,wait_until='domcontentloaded');pg.wait_for_timeout(350)
   src=pg.locator('#sources .jj-source-list>li>a')
   for i in range(src.count()):
    a0=src.nth(i);href=a0.evaluate('e=>e.href');label=a0.inner_text();row={'route':route,'width':w,'index':i,'href':href,'label':label,'status':'FAIL'}
    try:
     a0.scroll_into_view_if_needed();a0.focus();n=len(context.pages);a0.press('Enter')
     for _ in range(60):
      if pg.locator('#fc-scripture-reader[open]').count() or len(context.pages)>n:break
      pg.wait_for_timeout(100)
     d=pg.locator('#fc-scripture-reader[open]')
     if d.count():
      title=pg.locator('#fc-scripture-title').inner_text();assert title.strip()
      go=d.get_by_role('link',name='Go to source').first;assert go.count();source=go.evaluate('e=>e.href')
      assert urllib.parse.urlsplit(source).path==urllib.parse.urlsplit(href).path,(source,href,title)
      pg.screenshot(path=str(a.out/f'{len(rows)}-scripture.jpg'))
      pg.keyboard.press('Escape');d.wait_for(state='hidden');assert a0.evaluate('e=>e===document.activeElement')
      row.update(status='PASS',action='actual scripture popup',actual_title=title,source_href=source,focus_return=True)
     else:
      assert len(context.pages)>n,'no popup or scripture state'
      pop=context.pages[-1];pop.wait_for_load_state('domcontentloaded');actual=pop.url;assert urllib.parse.urlsplit(actual)._replace(fragment='')==urllib.parse.urlsplit(href)._replace(fragment=''),(actual,href);pop.close()
      row.update(status='PASS',action='actual external popup',actual_url=actual,controlled_external_response=True)
    except Exception as ex:
     row['error']=repr(ex);pg.screenshot(path=str(a.out/f'{len(rows)}-FAIL.jpg'))
     for i0 in range(2):pg.keyboard.press('Escape')
     for z in context.pages[1:]:z.close()
    rows.append(row);(a.out/'results.json').write_text(json.dumps({'candidate':a.candidate,'rows':rows},indent=2))
   context.close()
 br.close()
print(json.dumps({'rows':len(rows),'pass':sum(r['status']=='PASS' for r in rows),'fail':sum(r['status']=='FAIL' for r in rows)}))
