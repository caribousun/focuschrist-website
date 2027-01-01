import argparse,json,threading,http.server,subprocess,urllib.parse,hashlib,re
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('--route',required=True);ap.add_argument('--width',required=True,type=int);ap.add_argument('--candidate',required=True);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args()
def git(*x):return subprocess.check_output(['git',*x],text=True).strip()
assert git('rev-parse','HEAD^')==a.candidate
c={'commit':a.candidate,'tree':git('rev-parse',a.candidate+'^{tree}'),'parent':git('rev-parse',a.candidate+'^')};a.out.mkdir(parents=True,exist_ok=True)
h={390:844,1366:848,1920:1000}[a.width]
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*x):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{srv.server_port}';rows=[]
selector='a[data-hero-viewer],a[data-full-image-viewer],a[data-topic-artwork-detail],a[data-artwork-detail],a[aria-haspopup="dialog"][data-full-image-alt]'
def sha(b):return hashlib.sha256(b).hexdigest()
def path(url):return urllib.parse.urlsplit(url).path
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--no-sandbox']);pg=b.new_page(viewport={'width':a.width,'height':h},device_scale_factor=1);pg.set_default_timeout(5000)
 def reset():
  pg.goto(base+a.route,wait_until='domcontentloaded');pg.evaluate('document.fonts.ready');pg.wait_for_timeout(300)
 def expand():
  for _ in range(500):
   q=pg.locator('details:not([open]) > summary:visible').first
   if not q.count():return
   q.scroll_into_view_if_needed();q.focus();q.press('Enter');pg.wait_for_timeout(35)
  raise AssertionError('unresolved visible closed native details')
 def census():
  return pg.evaluate("""sel=>{const key=e=>{if(e.id&&document.querySelectorAll('#'+CSS.escape(e.id)).length===1)return '#'+CSS.escape(e.id);let a=[];while(e&&e!==document.body){const p=e.parentElement;a.unshift(e.tagName.toLowerCase()+':nth-child('+([...p.children].indexOf(e)+1)+')');e=p}return 'body>'+a.join('>')};return [...document.querySelectorAll(sel)].filter(e=>!e.closest('dialog,nav,footer')).map(e=>({selector:key(e),href:e.href,label:e.getAttribute('aria-label')||e.innerText,visible:!!(e.getBoundingClientRect().width&&e.getBoundingClientRect().height&&getComputedStyle(e).visibility!=='hidden'),hero:e.hasAttribute('data-hero-viewer')}))}""",selector)
 def modal():
  return pg.evaluate("""()=>[...document.querySelectorAll('dialog[open],.fc-full-image-viewer[open]')].map(e=>({id:e.id,cls:e.className,images:[...e.querySelectorAll('img')].filter(i=>i.getBoundingClientRect().width>1&&i.getBoundingClientRect().height>1).map(i=>({src:i.currentSrc||i.src,w:i.naturalWidth,h:i.naturalHeight}))}))""")
 def settled():
  for _ in range(50):
   modes=modal()
   if modes and any(i['w']>0 for m in modes for i in m['images']):return modes
   pg.wait_for_timeout(120)
  raise AssertionError('no settled visible loaded art dialog '+repr(modal()))
 def shot(name):
  p=a.out/(name+'.jpg');pg.screenshot(path=str(p),type='jpeg',quality=85);return {'path':str(p),'sha256':sha(p.read_bytes())}
 def image_bytes(modes):
  out=[]
  for m in modes:
   for i in m['images']:
    if i['w'] and i['src'].startswith(base):
     r=pg.request.get(i['src']);assert r.ok and r.headers.get('content-type','').startswith('image/');out.append(dict(i,sha256=sha(r.body()),status=r.status))
  assert out,'no actual image bytes';return out
 def close():
  for _ in range(5):
   if not modal():return
   pg.keyboard.press('Escape');pg.wait_for_timeout(160)
  assert not modal(),'dialog remains'
 def source_click(z):
  href=z.evaluate('e=>e.href');u=urllib.parse.urlsplit(href);assert u.scheme in ('https','http') and u.hostname not in ('127.0.0.1','localhost')
  net=re.compile('^'+re.escape(urllib.parse.urlunsplit((u.scheme,u.netloc,u.path,u.query,'')))+r'(?:#.*)?$')
  seen=[]
  def handler(rt):
   seen.append(rt.request.url);rt.fulfill(status=200,content_type='text/html',body='<title>Controlled source destination</title>')
  pg.context.route(net,handler)
  try:
   if z.get_attribute('target')=='_blank':
    with pg.expect_popup(timeout=6000) as captured:z.click()
    popup=captured.value;popup.wait_for_load_state('domcontentloaded');actual=popup.url;popup.close();same=False
   else:
    with pg.expect_navigation(timeout=6000,wait_until='domcontentloaded'):z.click()
    actual=pg.url;same=True
   assert seen and urllib.parse.urlsplit(actual)._replace(fragment='')==u._replace(fragment=''),(href,actual,seen)
   if same:reset();expand()
   return {'expected':href,'actual':actual,'requested':seen,'controlled_destination_only':True,'same_tab':same}
  finally:pg.context.unroute(net,handler)
 reset();initial=census();expand();opened=census();controls=list({x['selector']:x for x in initial+opened if x['visible']}.values())
 (a.out/'art-census.json').write_text(json.dumps({'candidate':c,'route':a.route,'width':a.width,'initial':initial,'expanded':opened,'required_controls':controls},indent=2))
 for idx,e in enumerate(controls):
  row={'candidate':c,'route':a.route,'width':a.width,'control':e};prefix=f'{idx:03d}'
  try:
   l=pg.locator(e['selector']);assert l.count()==1 and l.is_visible()
   selected=l.evaluate('(e)=>e.hasAttribute("data-hero-viewer")&&window.fcHeroImageSource?window.fcHeroImageSource(e):e.href')
   l.scroll_into_view_if_needed();l.focus();l.press('Enter');m=settled();row.update(open_proof=shot(prefix+'-detail'),detail=m,detail_bytes=image_bytes(m),selected_source=selected)
   f=pg.locator('dialog[open] [data-full-image-viewer]:visible,dialog[open] #artGalleryStandaloneFull:visible').first
   if f.count():
    fullhref=f.evaluate('e=>e.href');f.scroll_into_view_if_needed();f.focus();f.press('Enter')
    for _ in range(50):
     fm=settled()
     imgs=image_bytes(fm)
     if any(path(i['src'])==path(fullhref) for i in imgs):break
     pg.wait_for_timeout(100)
    assert any(path(i['src'])==path(fullhref) for i in imgs),(fullhref,imgs)
    assert path(fullhref)==path(selected),(fullhref,selected)
    row.update(full_proof=shot(prefix+'-full'),full_href=fullhref,full_images=imgs)
    pg.keyboard.press('Escape');pg.wait_for_timeout(180)
   else:
    assert any(path(i['src'])==path(selected) for i in row['detail_bytes']),(selected,row['detail_bytes'])
    row['direct_full_image']=True
   links=pg.locator('dialog[open] a[href^="https://"]:visible,dialog[open] a[href^="http://"]:visible')
   sources=[];j=0
   while j<links.count():
    z=links.nth(j);v=source_click(z);sources.append(v)
    if v['same_tab']:
     l=pg.locator(e['selector']);l.focus();l.press('Enter');settled()
    j+=1
   row['modal_source_clicks']=sources;close();row['focus_return']=pg.locator(e['selector']).evaluate('e=>document.activeElement===e');assert row['focus_return'];row['status']='PASS'
  except Exception as ex:
   row.update(status='FAIL',error=repr(ex),failure_proof=shot(prefix+'-FAIL'));reset();expand()
  rows.append(row)
 # All source controls in main narrative, including expanded native panels; no external contents fetched.
 sources=pg.evaluate("""()=>[...document.querySelectorAll('main a[href^="https://"],main a[href^="http://"]')].filter(e=>!e.closest('dialog')&&e.getBoundingClientRect().width&&e.getBoundingClientRect().height).map(e=>({href:e.href,label:e.textContent.trim(),target:e.target}))""")
 source_rows=[]
 for idx,q in enumerate(sources):
  try:
   loc=pg.locator('main a[href^="https://"]:visible,main a[href^="http://"]:visible').nth(idx);assert loc.evaluate('e=>e.href')==q['href'];result=source_click(loc);source_rows.append(dict(q,status='PASS',actual=result))
  except Exception as ex:source_rows.append(dict(q,status='FAIL',error=repr(ex)));reset();expand()
 b.close()
(a.out/'art-source-results.json').write_text(json.dumps({'candidate':c,'route':a.route,'width':a.width,'art':rows,'source_controls':source_rows,'art_count':len(controls),'art_fail':sum(q['status']=='FAIL' for q in rows),'source_fail':sum(q['status']=='FAIL' for q in source_rows)},indent=2))
print(json.dumps({'route':a.route,'width':a.width,'art':len(rows),'art_fail':sum(q['status']=='FAIL' for q in rows),'source':len(source_rows),'source_fail':sum(q['status']=='FAIL' for q in source_rows)}))
