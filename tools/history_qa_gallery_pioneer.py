import argparse,hashlib,json,http.server,threading,subprocess,urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('--route',required=True);ap.add_argument('--width',required=True,type=int);ap.add_argument('--candidate',required=True);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args();h={390:844,1366:848,1920:1000}[a.width]
def git(*x):return subprocess.check_output(['git',*x],text=True).strip()
assert git('rev-parse','HEAD^')==a.candidate
c={'commit':a.candidate,'tree':git('rev-parse',a.candidate+'^{tree}'),'parent':git('rev-parse',a.candidate+'^')};a.out.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*x):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=srv.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{srv.server_port}'
def path(u):return urllib.parse.urlsplit(u).path
def sha(b):return hashlib.sha256(b).hexdigest()
rows=[]
with sync_playwright() as pw:
 br=pw.chromium.launch(headless=True,args=['--no-sandbox']);pg=br.new_page(viewport={'width':a.width,'height':h},device_scale_factor=1);pg.set_default_timeout(8000);requests=[]
 def route(rt):
  u=rt.request.url
  if u.startswith(base) or u.startswith(('data:','blob:')):rt.continue_()
  else:
   requests.append({'url':u,'type':rt.request.resource_type});rt.abort()
 pg.context.route('**/*',route)
 def shot(name):
  f=a.out/f'{name}.jpg';pg.screenshot(path=str(f),type='jpeg',quality=85);return {'path':str(f),'sha256':sha(f.read_bytes())}
 def action(label,fn):
  n=len(rows);r={'label':label,'candidate':c,'width':a.width,'route':a.route}
  try:r.update(fn(n) or {});r['status']='PASS'
  except Exception as ex:r.update(status='FAIL',error=repr(ex),failure=shot(f'{n:03d}-FAIL'))
  rows.append(r)
 if a.route=='/art-gallery.html':
  old={r['id'] for r in json.loads(git('show',c['parent']+':art-gallery.json'))['artworks']}
  now=json.loads(Path('art-gallery.json').read_text())['artworks'];added=[r for r in now if r['id'] not in old and r['occurrences'][0]['kind']!='gallery-only']
  for art in added:
   def go(n,art=art):
    src=art['occurrences'][0];pg.goto(base+'/art-gallery.html?picture='+art['id'],wait_until='domcontentloaded');d=pg.locator('#artGalleryDialog[open]');d.wait_for(state='visible',timeout=22000)
    fr=pg.locator('#artGalleryFrame');fr.wait_for(state='visible',timeout=20000);frame=fr.element_handle().content_frame();assert frame
    frame.locator('html[data-gallery-artwork-ready="'+src['id']+'"]').wait_for(state='attached',timeout=18000)
    u=urllib.parse.urlsplit(frame.url);assert u.path==src['page'] and urllib.parse.parse_qs(u.query).get('gallery-art')==[src['id']]
    def images():return frame.locator('dialog[open] img:visible').evaluate_all('es=>es.map(e=>({src:e.currentSrc||e.src,w:e.naturalWidth,h:e.naturalHeight}))')
    for _ in range(60):
     imgs=images()
     if any(q['w']>0 and path(q['src']) in (art['fullImage'],art['thumbnail']) for q in imgs):break
     pg.wait_for_timeout(100)
    assert any(q['w']>0 and path(q['src']) in (art['fullImage'],art['thumbnail']) for q in imgs),imgs
    detail=shot(f'{n:03d}-detail');ln=frame.locator('dialog[open] [data-full-image-viewer]:visible').first;assert ln.count();href=ln.evaluate('e=>e.href');assert path(href)==art['fullImage'],(href,art['fullImage'])
    ln.scroll_into_view_if_needed();ln.focus();ln.press('Enter')
    for _ in range(60):
     full=images()
     if frame.locator('dialog[open]').count()>1 and any(q['w']>0 and path(q['src'])==art['fullImage'] for q in full):break
     pg.wait_for_timeout(100)
    assert frame.locator('dialog[open]').count()>1 and any(q['w']>0 and path(q['src'])==art['fullImage'] for q in full),full
    fp=shot(f'{n:03d}-full');resp=pg.request.get(href);assert resp.ok and resp.headers.get('content-type','').startswith('image/')
    for _ in range(5):
     if not d.count():break
     pg.keyboard.press('Escape');pg.wait_for_timeout(200)
    assert not d.count(),'Gallery modal remains open'
    return {'art_id':art['id'],'source':src,'frame_url':frame.url,'detail_images':imgs,'full_images':full,'full_href':href,'full_sha256':sha(resp.body()),'detail_proof':detail,'full_proof':fp}
   action('Gallery exact topic artwork '+art['id'],go)
 else:
  def reset():
   pg.goto(base+'/pioneers.html',wait_until='domcontentloaded');pg.evaluate('document.fonts.ready');pg.wait_for_timeout(250)
  reset()
  for id in ['journey-timeline','trail-timeline','rescue-timeline']:
   q=pg.locator('#'+id+' > summary');q.focus();q.press('Enter');assert pg.locator('#'+id).evaluate('e=>e.open')
  controls=pg.locator('[data-focus-expand]');assert controls.count()==29,controls.count()
  for i in range(controls.count()):
   z=controls.nth(i);topic=z.get_attribute('data-topic')
   def expand(n,z=z,topic=topic):
    before=len(requests);z.scroll_into_view_if_needed();z.focus();z.press('Enter');p=z.locator('.ai-response');p.wait_for(state='visible',timeout=8000)
    for _ in range(80):
     md=z.get_attribute('data-focuschrist-disclosure-mode');st=p.get_attribute('data-focuschrist-research-state')
     if st=='complete' or (md and md not in ('loading','pending') and p.inner_text().strip()):break
     pg.wait_for_timeout(100)
    assert z.get_attribute('aria-expanded')=='true';text=p.inner_text();assert text and 'Researching this topic' not in text
    evidence=shot(f'{n:03d}-expanded');meta={'mode':md,'state':st,'loaded':p.get_attribute('data-focuschrist-loaded'),'text':text,'sources':p.locator('a[href]').evaluate_all('es=>es.map(e=>({href:e.href,text:e.innerText}))'),'external_requests':requests[before:],'paragraphs':p.locator('p').count(),'expanded_proof':evidence}
    assert not any(q['type'] in ('xhr','fetch') for q in requests[before:]),meta
    collapse=p.locator('.pioneer-collapse-action').first
    if collapse.count() and collapse.is_visible():collapse.click()
    else:z.focus();z.press('Space')
    pg.wait_for_timeout(100);assert z.get_attribute('aria-expanded')=='false'
    return meta
   action('Pioneer inner '+topic,expand)
  reset();clear=pg.locator('#clearBtn');inp=pg.locator('#userInput');chat=pg.locator('#chatBox')
  def ask(n,trigger):
   before=chat.inner_text();request_at=len(requests);trigger()
   for _ in range(80):
    text=chat.inner_text()
    if text!=before and text.strip() and not ('Researching' in text.splitlines()[-1] or 'Thinking' in text.splitlines()[-1]):break
    pg.wait_for_timeout(100)
   assert text!=before and text.strip();assert not any(q['type'] in ('xhr','fetch') for q in requests[request_at:]),requests[request_at:]
   proof=shot(f'{n:03d}-answer');links=chat.locator('a[href]').evaluate_all('es=>es.map(e=>({href:e.href,text:e.innerText}))');clear.click();pg.wait_for_timeout(150)
   return {'response_text':text,'source_links':links,'proof':proof,'external_requests':requests[request_at:]}
  action('Pioneer Ask text question',lambda n:ask(n,lambda:(inp.fill('Who was John Tanner?'),pg.locator('#sendBtn').click())))
  topic_buttons=pg.locator('.category-btn');assert topic_buttons.count()==18
  for i in range(topic_buttons.count()):
   t=topic_buttons.nth(i);label=t.inner_text();action('Pioneer reviewed topic '+label,lambda n,t=t:ask(n,lambda:t.click()))
  action('Pioneer New Question clear',lambda n:(clear.click(),{'empty_input':inp.input_value(),'chat':chat.inner_text()})[1])
 br.close()
(a.out/'replay.json').write_text(json.dumps({'candidate':c,'route':a.route,'width':a.width,'results':rows},indent=2));print(json.dumps({'route':a.route,'width':a.width,'pass':sum(r['status']=='PASS' for r in rows),'fail':sum(r['status']=='FAIL' for r in rows)}))
