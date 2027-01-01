#!/usr/bin/env python3
"""Exact newly indexed parable Gallery and search native proof; no deploy."""
import argparse,hashlib,http.server,json,subprocess,threading,urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def git(*a):return subprocess.check_output(['git',*a]).decode().strip()
def sha(b):return hashlib.sha256(b).hexdigest()
def snap(p,f):p.screenshot(path=str(f),type='png');return {'path':str(f),'sha256':sha(f.read_bytes())}
def path(u):return urllib.parse.urlsplit(u).path
p=argparse.ArgumentParser();p.add_argument('--candidate',required=True);p.add_argument('--tree',required=True);p.add_argument('--width',type=int,required=True);p.add_argument('--out',type=Path,required=True);args=p.parse_args()
assert git('rev-parse',args.candidate+'^{tree}')==args.tree and (git('rev-parse','HEAD')==args.candidate or git('rev-parse','HEAD^')==args.candidate)
parent=git('rev-parse',args.candidate+'^')
old=json.loads(subprocess.check_output(['git','show',parent+':art-gallery.json']))['artworks'];new=json.load(open('art-gallery.json'))['artworks'];oldids={x['id'] for x in old}
rows=[a for a in new if a['id'] not in oldids and any('/jesus-christ/parables/' in q.get('sourceHref','') or '/jesus-christ/parables/' in q.get('page','') for q in a.get('occurrences',[]))]
# If gallery-only record authoring uses a different route field, retain all new image paths from precise parable candidate families.
rows=[a for a in new if a['id'] not in oldids and ('/assets/page-art/parable-rhythm/' in a['fullImage'] or '/assets/page-art/hero-20270101/' in a['fullImage'] or '/assets/page-art/jesus-journey/' in a['fullImage'] and 'desktop-panorama-20261231' in a['fullImage'])];assert rows
target_ids={"390":["art-54572e3c41ec","art-657a23708aab","art-7e8263f796c0","art-a5ce24db758f","art-8dbdf1f1b708","art-bb5fa6956ed1","art-b47f5e2027fe","art-681564595f15","art-67b397cecfc8","art-6401251c0deb","art-db1b2b005d7a","art-69178f2fdc3a","art-8adb983b0fe0","art-d07ccae662c0","art-099b7f4e5b88","art-3d06c75ef604","art-e1290bb0a8a2","art-56bb44fbb8ff","art-126e41c2a49a","art-c93833f3d769","art-16662900b274","art-43ca0a3b4c04","art-bb07a3dde637","art-e8766c5a5817","art-ec939cd4e4a6","art-cb3263f8c2b7","art-176b4d2f1e74","art-07833e510213","art-04edad5c4f29"],"1366":["art-8dbdf1f1b708","art-6401251c0deb","art-3d06c75ef604","art-04edad5c4f29"],"1920":["art-8dbdf1f1b708","art-6401251c0deb","art-3d06c75ef604"]}[str(args.width)];rows=[a for a in rows if a['id'] in target_ids];assert len(rows)==len(target_ids)
args.out.mkdir(parents=True,exist_ok=True);server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
res=[];search=[];h={390:844,1366:848,1920:1000}[args.width]
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,args=['--no-sandbox']);pg=b.new_page(viewport={'width':args.width,'height':h})
 for k,a in enumerate(rows):
  row={'id':a['id'],'expected':a['fullImage'],'status':'FAIL'}
  try:
   pg.goto(base+'/art-gallery.html?picture='+urllib.parse.quote(a['id']),wait_until='domcontentloaded',timeout=30000)
   source=a['occurrences'][0];row['kind']=source['kind']
   if source['kind']=='gallery-only':
    pg.locator('#artGalleryDialog[open] #artGalleryStandaloneImage').wait_for(state='visible',timeout=15000)
    pg.wait_for_function("()=>{let i=document.getElementById('artGalleryStandaloneImage');return i&&i.complete&&i.naturalWidth>0&&i.getBoundingClientRect().height>5}",timeout=12000)
    im=pg.locator('#artGalleryStandaloneImage');src=im.evaluate('e=>e.currentSrc');assert path(src)==a['fullImage'];rr=pg.request.get(src);assert rr.ok
    row['actual']={'src':src,'natural':im.evaluate('e=>[e.naturalWidth,e.naturalHeight]'),'sha256':sha(rr.body())};row['study_href']=pg.locator('#artGalleryStandaloneStudy').get_attribute('href');assert '/jesus-christ/parables/' in row['study_href']
    row['open_proof']=snap(pg,args.out/f'{k:03d}-gallery.png')
    full=pg.locator('#artGalleryStandaloneFull');assert full.is_visible();href=full.evaluate('e=>e.href');assert path(href)==a['fullImage']
    full.focus();target=full.get_attribute('target')
    if target=='_blank':
     with pg.expect_popup(timeout=10000) as x:full.press('Enter')
     q=x.value;q.wait_for_load_state('domcontentloaded');row['full_destination']=q.url;assert path(q.url)==a['fullImage'];q.locator('img').first.wait_for(state='visible');assert q.locator('img').first.evaluate('i=>i.complete&&i.naturalWidth>0');row['full_proof']=snap(q,args.out/f'{k:03d}-full.png');q.close()
    else:
     full.press('Enter');pg.wait_for_url(href,timeout=10000);row['full_destination']=pg.url;assert path(pg.url)==a['fullImage'];pg.locator('img').first.wait_for(state='visible');assert pg.locator('img').first.evaluate('i=>i.complete&&i.naturalWidth>0');row['full_proof']=snap(pg,args.out/f'{k:03d}-full.png');pg.go_back(wait_until='domcontentloaded')
    if pg.locator('#artGalleryDialog[open]').count():
     pg.keyboard.press('Escape');pg.locator('#artGalleryDialog[open]').wait_for(state='hidden');pg.wait_for_function("(id)=>document.activeElement?.closest('[data-gallery-card]')?.dataset.galleryCard===id",arg=a['id'],timeout=3000);row['focus_return']=True;row['focus_card_id']=pg.evaluate("()=>document.activeElement?.closest('[data-gallery-card]')?.dataset.galleryCard||null")
   elif source['kind']=='topic':
    pg.locator('#artGalleryDialog[open] #artGalleryFrame').wait_for(state='visible',timeout=20000)
    frame=pg.frame_locator('#artGalleryFrame')
    panel=frame.locator('#topicArtworkDetailDialog[open]');panel.wait_for(state='visible',timeout=12000)
    im=panel.locator('img').first;im.wait_for(state='visible');im.evaluate("i=>i.decode()");src=im.evaluate('e=>e.currentSrc');assert path(src)==a['fullImage'],(src,a['fullImage'])
    rr=pg.request.get(src);assert rr.ok;row['actual']={'src':src,'natural':im.evaluate('e=>[e.naturalWidth,e.naturalHeight]'),'sha256':sha(rr.body())}
    orig=panel.locator('[data-gallery-original]');orig.wait_for(state='visible');row['study_href']=orig.evaluate('e=>e.href');assert path(row['study_href'])==source['page']
    row['open_proof']=snap(pg,args.out/f'{k:03d}-embedded-gallery.png')
    full=panel.locator('[data-full-image-viewer]').first;full.wait_for(state='visible');full.focus();full.press('Enter')
    viewer=frame.locator('dialog.fc-full-image-viewer[open]');viewer.wait_for(state='visible',timeout=12000);v=viewer.locator('img').first;v.wait_for(state='visible');v.evaluate('i=>i.decode()')
    row['full_destination']=v.evaluate('i=>i.currentSrc');assert path(row['full_destination'])==a['fullImage'];assert v.evaluate('i=>i.naturalWidth>0&&i.getBoundingClientRect().height>5')
    row['full_proof']=snap(pg,args.out/f'{k:03d}-embedded-full.png')
    viewer.locator('.fc-full-image-close').click();viewer.wait_for(state='hidden')
    row['full_focus_return']=full.evaluate('e=>e===document.activeElement');assert row['full_focus_return']
    # Click the actual inner close; parent bridge closes the outer dialog and returns to exact originating card.
    panel.locator('button[aria-label*="Close"]').first.click();pg.locator('#artGalleryDialog[open]').wait_for(state='hidden',timeout=10000)
    pg.wait_for_function("(id)=>document.activeElement?.closest('[data-gallery-card]')?.dataset.galleryCard===id",arg=a['id'],timeout=3000);row['focus_return']=True;row['focus_card_id']=pg.evaluate("()=>document.activeElement?.closest('[data-gallery-card]')?.dataset.galleryCard||null")
   else:raise ValueError('unreviewed gallery occurrence: '+source['kind'])
   row['status']='PASS'
  except Exception as ex:row['error']=repr(ex);row['failure_proof']=snap(pg,args.out/f'{k:03d}-FAIL.png')
  res.append(row);(args.out/'gallery-results.json').write_text(json.dumps({'candidate':args.candidate,'tree':args.tree,'width':args.width,'rows':res},indent=2))
 b.close()
print('Gallery settled focus',len(res),sum(x['status']=='PASS' for x in res))
