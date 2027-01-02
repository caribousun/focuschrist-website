#!/usr/bin/env python3
"""R4 exact figure centering, art source, background and real hidden detail replay."""
import argparse,json,urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
from parable_native_qa import g,serve,Quiet,old_handler,measure,delta,finish,save,pathof,hashbytes,close,loadwait
from parable_r2_target_native import jpeg,targets,visible_wait
WHS=((390,844),(1366,848),(1920,1000))
ROUTES=['blind-guides','bridegroom','closed-door','divided-house','hearing','hen-chicks','householder','king-war','kingdom','mote-beam','new-wineskins','parent-gifts','persistent-widow','returning-spirit','rich-fool','stewardship','tower-builder','tree-fruit','unjust-steward','vine-branches','wedding-places']

def open_detail(pg,loc):
 chain=loc.evaluate("""e=>{const a=[];for(let d=e.closest('details');d;d=d.parentElement?.closest('details')){d.dataset.qaOpen='d'+Math.random().toString(36).slice(2);a.unshift('[data-qa-open="'+d.dataset.qaOpen+'"]')}return a}""")
 for sel in chain:
  d=pg.locator(sel)
  if not d.evaluate('e=>e.open'):
   s=d.locator(':scope>summary');s.scroll_into_view_if_needed();s.focus();s.press('Enter');assert d.evaluate('e=>e.open')
 assert loc.is_visible(),'target hidden'
def click_art(pg,a,folder,name):
 close(pg);open_detail(pg,a);a.scroll_into_view_if_needed();a.focus();assert a.evaluate('e=>e===document.activeElement'),'target focus not reached'
 expected=pathof(a.evaluate('e=>e.href'));a.press('Enter')
 d,im=loadwait(pg);row={'expected':expected,'detail':im,'detail_proof':jpeg(pg,folder/f'{name}-detail.jpg')}
 full=d.locator('[data-full-image-viewer]').first
 if full.count() and full.is_visible():
  full.focus();full.press('Enter')
  # Need actual full viewer decoded and exact source, not a visible stale prior modal.
  pg.wait_for_function("""u=>{let d=document.querySelector('dialog.fc-full-image-viewer[open]');let i=d?.querySelector('img');return i&&i.complete&&i.naturalWidth>0&&!i.hidden&&new URL(i.currentSrc).pathname===u&&d.querySelector('.fc-full-image-feedback')?.hidden}""",arg=expected,timeout=12000)
  d,im=loadwait(pg)
 else:assert d.evaluate("e=>e.classList.contains('fc-full-image-viewer')")
 row.update(full=im,full_proof=jpeg(pg,folder/f'{name}-full.jpg'))
 assert pathof(im['src'])==expected,(expected,im['src'])
 assert im['visible'] and im['box']['w']>5 and im['box']['h']>5
 close(pg);assert a.evaluate('e=>e===document.activeElement'),'focus did not return'
 row['status']='PASS';return row
def figures(pg,folder):
 q=[]
 for i,f in enumerate(pg.locator('figure[id^="picture-rhythm-"]:has(>figcaption[hidden])').all()):
  r={'id':f.get_attribute('id'),'status':'FAIL'}
  try:
   open_detail(pg,f);f.scroll_into_view_if_needed();pg.evaluate("""e=>{let b=e.getBoundingClientRect();scrollTo(0,scrollY+b.top-88)}""",f.element_handle());visible_wait(pg)
   z=f.evaluate("""e=>{let i=e.querySelector('img'),a=e.querySelector(':scope>a'),c=e.querySelector(':scope>figcaption'),p=e.parentElement,st=getComputedStyle(e),ps=getComputedStyle(p),b=n=>{let r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}},box=b(e),parent=b(p),insetLeft=parseFloat(ps.paddingLeft)+parseFloat(ps.borderLeftWidth),insetRight=parseFloat(ps.paddingRight)+parseFloat(ps.borderRightWidth);return{box,anchor:b(a),image:b(i),parent,content:[parent.x+insetLeft,parent.right-insetRight],actual_src:i.currentSrc,natural:[i.naturalWidth,i.naturalHeight],complete:i.complete,fit:getComputedStyle(i).objectFit,display:st.display,columns:st.gridTemplateColumns,caption_hidden:c.hidden,caption_display:getComputedStyle(c).display,scrollY,viewport:[innerWidth,innerHeight]}}""")
   r['geometry']=z;r['proof']=jpeg(pg,folder/f'figure-{i:02d}.jpg')
   assert z['complete'] and z['natural'][0]>0,'foreground not decoded'
   assert z['caption_hidden'] and z['caption_display']=='none','hidden caption semantics changed'
   b=z['box'];im=z['image'];a=z['anchor'];l,rr=z['content'];assert abs((b['x']-l)-(rr-b['right']))<=2,('not centered',z)
   assert abs(a['w']-b['w'])<=3 and abs(im['w']-a['w'])<=3,('unused horizontal figure column',z)
   assert abs(im['w']/im['h']-z['natural'][0]/z['natural'][1])<=.025,('distorted image',z)
   assert z['display']=='block' or len(z['columns'].split())<=1,('multiple grid tracks remain',z)
   assert b['w']<=761 and b['x']>=-1 and b['right']<=z['viewport'][0]+1
   r['artwork']=click_art(pg,f.locator(':scope>a'),folder,f'figure-{i:02d}');r['status']='PASS'
  except Exception as e:r['error']=repr(e);r['failure_proof']=jpeg(pg,folder/f'figure-{i:02d}-FAIL.jpg')
  q.append(r)
 return q
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True);ap.add_argument('--tree',required=True);ap.add_argument('--lane',type=int,required=True);ap.add_argument('--lanes',type=int,default=7);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args()
 head=g('rev-parse','HEAD');assert g('rev-parse',a.candidate+'^{tree}')==a.tree;assert g('rev-parse','HEAD^')==a.candidate
 assert all(p.startswith(('tools/','.github/workflows/')) for p in g('diff','--name-only',a.candidate,head).splitlines())
 routes=['/jesus-christ/parables/'+r+'.html' for r in ROUTES]+['/answers/settle-this-in-your-hearts.html']
 old_commit='78a1084371de7a40afae5116aa68444b62fedb59';old_tree='28cc5dc62c4f8055adae9a53f717316e3e626013';assert g('rev-parse',old_commit+'^{tree}')==old_tree
 server,base=serve(Quiet);oldserver,oldbase=serve(old_handler(old_commit));a.out.mkdir(parents=True,exist_ok=True);summary=[]
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
  for route in routes[a.lane-1::a.lanes]:
   for w,h in WHS:
    folder=a.out/(route.strip('/').replace('/','_')+'-'+str(w));folder.mkdir();row={'candidate_commit':a.candidate,'candidate_tree':a.tree,'overlay_count':0,'route':route,'width':w,'height':h,'status':'FAIL'}
    pg=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);old=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=1);errors=[];missing=[]
    pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('response',lambda x:missing.append([x.status,x.url]) if x.status>=400 and x.url.startswith(base) else None)
    try:
     ob=measure(old,oldbase+route,folder,'r2',old_commit,old_tree);old.close();nb=measure(pg,base+route,folder,'r4',a.candidate,a.tree);row['reference']=ob;row['native']=nb;row['opening_layout_delta']=delta(ob,nb)
     if route.startswith('/answers/'):
      target=pg.locator('#personal-reflection figure[data-linked-picture-reference="modern-prayer"] > a');assert target.count()==1;row['settle_prayer']=click_art(pg,target,folder,'settle-modern-prayer')
     else:
      row['figures']=figures(pg,folder);assert row['figures'],'missing expected rhythm art'
      pg.goto(base+route,wait_until='domcontentloaded');finish(pg);row['targets']=targets(pg,folder)
     row['status']='PASS' if not row['opening_layout_delta'] and all(x['status']=='PASS' for x in row.get('figures',[])+row.get('targets',[])) and row.get('settle_prayer',{}).get('status','PASS')=='PASS' and not errors and not missing else 'FAIL'
    except Exception as e:row['error']=repr(e);row['failure_proof']=jpeg(pg,folder/'FAIL.jpg')
    finally:
     row['errors']=errors;row['missing_resources']=missing
     try:old.close()
     except:pass
     pg.close()
    save(folder/'result.json',row);summary.append({k:row[k] for k in ('route','width','status')}|{'figures':len(row.get('figures',[])),'targets':len(row.get('targets',[])),'figure_fails':sum(x['status']!='PASS' for x in row.get('figures',[])),'target_fails':sum(x['status']!='PASS' for x in row.get('targets',[])),'opening_delta':row.get('opening_layout_delta'),'error':row.get('error')});print(summary[-1],flush=True)
  browser.close()
 save(a.out/'summary.json',summary)
if __name__=='__main__':main()
