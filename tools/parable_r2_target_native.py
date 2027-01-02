#!/usr/bin/env python3
"""Exact no-overlay target visual proof; QA-only. Native Chrome, three widths."""
import argparse,hashlib,io,json,re,urllib.parse,xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
from parable_native_qa import g,serve,Quiet,old_handler,measure,delta,finish,artworks,save,pathof,hashbytes,close,loadwait,snap

WHS=((390,844),(1366,848),(1920,1000))
TARGET='[style*="/assets/page-art/parable-section-bg/"]'
def jpeg(pg,p):
 pg.screenshot(path=str(p),type='jpeg',quality=90)
 return {'path':str(p),'sha256':hashbytes(p.read_bytes())}
def visible_wait(pg):
 pg.evaluate("""async()=>{let a=[...document.images].filter(i=>{let b=i.getBoundingClientRect();return b.width>0&&b.height>0&&b.top<innerHeight&&b.bottom>0});await Promise.race([Promise.allSettled(a.map(i=>i.decode())),new Promise(r=>setTimeout(r,4000))]);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}""")
 pg.wait_for_timeout(150)
def targets(pg,folder):
 inv=pg.locator(TARGET).evaluate_all("""es=>es.map((e,i)=>{e.dataset.qaScene=String(i); return {selector:'[data-qa-scene="'+i+'"]',element_id:e.id,tag:e.tagName,heading:(e.querySelector('h2,h3,h4,figcaption')?.innerText||e.innerText||'').trim().slice(0,250),expected:e.getAttribute('style').match(/\\/assets\\/page-art\\/parable-section-bg\\/[^"' )]+/)[0]}})""")
 rows=[]
 for i,rec in enumerate(inv):
  row={**rec,'status':'FAIL'};loc=pg.locator(rec['selector'])
  try:
   # open only actual ancestors using their native summaries, not direct forced state
   chain=loc.evaluate("""e=>{const a=[];for(let d=e.closest('details');d;d=d.parentElement?.closest('details')){d.dataset.qaOpen='d'+Math.random().toString(36).slice(2);a.unshift('[data-qa-open="'+d.dataset.qaOpen+'"]')}return a}""")
   for sel in chain:
    d=pg.locator(sel)
    if not d.evaluate('e=>e.open'):
     s=d.locator(':scope>summary');s.scroll_into_view_if_needed();s.focus();s.press('Enter');assert d.evaluate('e=>e.open')
   assert loc.is_visible(),'target hidden in actual opened state'
   row['captures']=[]
   for position in ('top','mid'):
    pg.evaluate("""([sel,pos])=>{const e=document.querySelector(sel),r=e.getBoundingClientRect();const off=pos==='top'?0:Math.max(0,r.height/2-innerHeight/3);scrollTo({top:r.top+scrollY+off-82,behavior:'instant'});}""",[rec['selector'],position])
    visible_wait(pg)
    actual=loc.evaluate("""e=>{const box=n=>{let r=n.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,top:r.top,bottom:r.bottom,left:r.left,right:r.right}},layer=(n,p)=>getComputedStyle(n,p).backgroundImage,all=[e,...e.children];return{box:box(e),scrollY,viewport:[innerWidth,innerHeight],layers:all.flatMap(n=>['','::before','::after'].map(p=>({tag:n.tagName,p,background:layer(n,p||null),box:box(n)}))),images:[...e.querySelectorAll('img')].map(i=>({src:i.currentSrc,complete:i.complete,natural:[i.naturalWidth,i.naturalHeight],box:box(i)}))}}""")
    b=actual['box'];assert min(b['bottom'],actual['viewport'][1])-max(b['top'],65)>15,'target not actually visible'
    assert any(rec['expected'] in x['background'] for x in actual['layers']),'selected background not in actual CSS layer'
    src=pg.request.get(urllib.parse.urljoin(pg.url,rec['expected']));assert src.ok
    raw=src.body();dimensions=list(Image.open(io.BytesIO(raw)).size)
    row['source_sha256']=hashbytes(raw);row['source_dimensions']=dimensions
    visible_imgs=[im for im in actual['images'] if im['box']['w']>5 and im['box']['h']>5 and im['box']['bottom']>65 and im['box']['top']<actual['viewport'][1]]
    assert all(im['complete'] and im['natural'][0]>0 for im in visible_imgs),('visible foreground not decoded',visible_imgs)
    row['captures'].append({'position':position,'actual':actual,'proof':jpeg(pg,folder/f'scene-{i:03d}-{position}.jpg')})
   row['status']='PASS'
  except Exception as e:
   row['error']=repr(e);row['failure_proof']=jpeg(pg,folder/f'scene-{i:03d}-FAIL.jpg')
  rows.append(row)
 return rows

def gallery_hero(pg,folder,opened):
 # use exact prior art interaction harness on base, including actual hero version.
 return artworks(pg,folder,opened)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True);ap.add_argument('--tree',required=True);ap.add_argument('--lane',type=int,required=True);ap.add_argument('--lanes',type=int,default=23);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args()
 head=g('rev-parse','HEAD');assert g('rev-parse',a.candidate+'^{tree}')==a.tree;assert g('rev-parse','HEAD^')==a.candidate
 assert all(p.startswith(('tools/','.github/workflows/')) for p in g('diff','--name-only',a.candidate,head).splitlines())
 route_map=json.loads(Path('tools/hero-approved-baselines.json').read_text())
 routes=sorted({urllib.parse.urlsplit(x.text).path for x in ET.parse('sitemap.xml').iter() if x.tag.endswith('}loc') and x.text and '/jesus-christ/parables/' in x.text and x.text.endswith('.html')});assert len(routes)==69
 routes.append('/answers/settle-this-in-your-hearts.html')
 a.out.mkdir(parents=True,exist_ok=True);server,base=serve(Quiet);servers={route_map[r]['commit']:serve(old_handler(route_map[r]['commit']))[1] for r in routes}
 results=[]
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
  for r in routes[a.lane-1::a.lanes]:
   for w,h in WHS:
    folder=a.out/(r.strip('/').replace('/','_')+'-'+str(w));folder.mkdir()
    row={'candidate_commit':a.candidate,'candidate_tree':a.tree,'route':r,'width':w,'height':h,'overlay_count':0}
    pg=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);old=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
    errors=[];missing=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('response',lambda x:missing.append([x.status,x.url]) if x.status>=400 and x.url.startswith(base) else None)
    try:
     bc=route_map[r];assert g('rev-parse',bc['commit']+'^{tree}')==bc['tree']
     ob=measure(old,servers[bc['commit']]+r,folder,'approved',bc['commit'],bc['tree']);old.close()
     nb=measure(pg,base+r,folder,'candidate',a.candidate,a.tree);row['approved']=ob;row['native']=nb;row['opening_layout_delta']=delta(ob,nb)
     row['artwork']=gallery_hero(pg,folder,nb)
     pg.goto(base+r,wait_until='domcontentloaded');finish(pg)
     row['targets']=targets(pg,folder)
     row['status']='PASS' if not row['opening_layout_delta'] and all(x['status']=='PASS' for x in row['targets']+row['artwork']) and not errors and not missing and not nb['overflow'] else 'FAIL'
    except Exception as e:
     row['status']='FAIL';row['error']=repr(e);row['failure_proof']=jpeg(pg,folder/'FAIL.jpg')
    finally:
     row['errors']=errors;row['missing_resources']=missing
     try:old.close()
     except:pass
     pg.close()
    save(folder/'result.json',row);results.append({k:row[k] for k in ('route','width','status') }|{'target_count':len(row.get('targets',[])),'target_fail':sum(t['status']!='PASS' for t in row.get('targets',[])),'artwork_count':len(row.get('artwork',[])),'artwork_fail':sum(t['status']!='PASS' for t in row.get('artwork',[])),'opening_layout_delta':row.get('opening_layout_delta'),'error':row.get('error')});print(results[-1],flush=True)
  browser.close()
 save(a.out/'summary.json',results)
if __name__=='__main__':main()
