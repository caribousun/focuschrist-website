import argparse,hashlib,json,subprocess,threading,http.server,urllib.parse,xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright
JS=r"""()=>{const root=document.querySelector('main,[role=main]')||document.body;let all=[...root.querySelectorAll('p,figure,img,h2,h3,h4')];const seen=new Set();const sel=e=>{if(e.id&&document.querySelectorAll('#'+CSS.escape(e.id)).length===1)return '#'+CSS.escape(e.id);let a=[];for(let x=e;x&&x!==document.body;x=x.parentElement){a.unshift(x.tagName.toLowerCase()+':nth-child('+([...x.parentElement.children].indexOf(x)+1)+')');if(x.parentElement?.id){a.unshift('#'+CSS.escape(x.parentElement.id));break;}}return a.join('>')};const visible=e=>{let r=e.getBoundingClientRect();let c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=='hidden'&&c.display!=='none'&&!e.closest('[hidden],[aria-hidden="true"]')};const box=e=>{let r=e.getBoundingClientRect();return{x:r.x,y:r.y+scrollY,w:r.width,h:r.height}};const lines=e=>{let ys=[];let w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);while(w.nextNode()){let n=w.currentNode;if(!n.textContent.trim())continue;let r=document.createRange();r.selectNodeContents(n);for(let b of r.getClientRects())if(b.width>0&&b.height>0){let y=b.top+scrollY;if(!ys.some(v=>Math.abs(v-y)<3))ys.push(y)}}return ys.length};return all.map((e,i)=>{let kind=e.tagName.toLowerCase(),target=e,reason='';let context=e.closest('figure,article,section,details,[id]');if(kind==='img'){let f=e.closest('figure');if(f)return null;}if(kind==='figure'||kind==='img'){let image=kind==='img'?e:[...e.querySelectorAll('img')].find(x=>visible(x)&&x.naturalWidth>0);if(!image)return null;kind='foreground-candidate';target=image;reason=e.closest('nav,footer,.related-studies,.fc-life-directory,.fc-sacred-gallery')?'possible navigation image':'';return{event_id:sel(e),stable_selector:sel(e),dom_index:i,kind,visible:visible(target),doc_box:box(target),natural_width:image.naturalWidth,natural_height:image.naturalHeight,actual_src:image.currentSrc,context:context?sel(context):null,detail:e.closest('details')?(e.closest('details').id?'#'+CSS.escape(e.closest('details').id):'[data-fc-census-control='+e.closest('details').dataset.fcCensusControl+']'):null,proposed_exclusion:reason};}if(kind==='p'){let t=(e.innerText||e.textContent||'').replace(/\s+/g,' ').trim();let reason=e.closest('figcaption,nav,footer,header.fc-topic-opening,.fc-page-intro,.fc-life-opening,.cfm-hero__copy')?'caption/nav/hero':e.matches('[class*="eyebrow"],[class*="kicker"],[class*="credit"],[class*="source"],[class*="meta"]')?'possible label/source':'';return{event_id:sel(e),stable_selector:sel(e),dom_index:i,kind,visible:visible(e),doc_box:box(e),words:t.split(/\s+/).filter(Boolean).length,text:t,phone_text_lines:lines(e),phone_text_height:box(e).h,context:context?sel(context):null,detail:e.closest('details')?(e.closest('details').id?'#'+CSS.escape(e.closest('details').id):'[data-fc-census-control='+e.closest('details').dataset.fcCensusControl+']'):null,proposed_exclusion:reason};}return{event_id:sel(e),stable_selector:sel(e),dom_index:i,kind:'heading',visible:visible(e),doc_box:box(e),text:(e.innerText||'').trim(),context:context?sel(context):null,detail:e.closest('details')?(e.closest('details').id?'#'+CSS.escape(e.closest('details').id):'[data-fc-census-control='+e.closest('details').dataset.fcCensusControl+']'):null}}).filter(Boolean)}"""
def sha(x):return hashlib.sha256(x).hexdigest()
ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True);ap.add_argument('--tree',required=True);ap.add_argument('--lanes',type=int,default=15);ap.add_argument('--lane',type=int,required=True);ap.add_argument('--out',default='reading-census');ap.add_argument('--routes',type=Path);args=ap.parse_args()
out=Path(args.out);out.mkdir(exist_ok=True)
assert subprocess.check_output(['git','rev-parse','HEAD^'],text=True).strip()==args.candidate
assert subprocess.check_output(['git','rev-parse',args.candidate+'^{tree}'],text=True).strip()==args.tree
routes=sorted({urllib.parse.urlsplit(x.text).path or '/index.html' for x in ET.parse('sitemap.xml').iter() if x.tag=='{http://www.sitemaps.org/schemas/sitemap/0.9}loc' and x.text and urllib.parse.urlsplit(x.text).hostname in ('focuschrist.com','www.focuschrist.com')})
routes=['/index.html' if r=='/' else r for r in routes];routes=list(dict.fromkeys(routes));assert len(routes)==149,len(routes)
if args.routes:
 selected=json.loads(args.routes.read_text());assert set(selected)<=set(routes);routes=selected
else:routes=routes[args.lane-1::args.lanes]
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox'])
 for r in routes:
  pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
  pg.goto(f'http://127.0.0.1:{s.server_port}'+r,wait_until='networkidle',timeout=60000);pg.evaluate('document.fonts.ready')
  folder=out/r.strip('/').replace('/','_');folder.mkdir(exist_ok=True)
  pg.evaluate("""async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,12))}await new Promise(r=>setTimeout(r,200));scrollTo(0,0)}""")
  inventory=pg.evaluate('''()=>{const root=document.querySelector('main,[role=main]')||document.body;let i=0;return [...root.querySelectorAll('details,[aria-haspopup=dialog]')].map(e=>{if(!e.id)e.dataset.fcCensusControl='c'+String(++i);let selector=e.id?'#'+CSS.escape(e.id):'[data-fc-census-control='+e.dataset.fcCensusControl+']';return {state_id:selector,kind:e.tagName.toLowerCase()==='details'?'native-details':'dialog-control',selector,initially_open:!!e.open,summary:e.querySelector(':scope > summary')?.innerText||e.getAttribute('aria-label')||e.innerText?.slice(0,120)||''}})}''')
  for state in ('base','all-native-details-open'):
   if state!='base':
    pg.evaluate("""()=>document.querySelectorAll('details').forEach(d=>{if(!d.open)d.querySelector(':scope > summary')?.click()})""")
    pg.evaluate("""async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,10))}scrollTo(0,0)}""")
   rows=pg.evaluate(JS);rows.sort(key=lambda q:(q['doc_box']['y'] if q['visible'] else 1e12,q['dom_index']))
   for x in rows:
    if x['kind']=='foreground-candidate' and x.get('actual_src','').startswith('http'):
     try:x['source_sha256']=sha(pg.request.get(x['actual_src']).body())
     except Exception:x['source_sha256']=None
    x['identity_sha256']=sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
   raw={'candidate_commit':args.candidate,'candidate_tree':args.tree,'route':r,'width':390,'state':state,'expanded_inventory':inventory,'ordered_census':rows,'paragraph_census':[x for x in rows if x['kind']=='p']}
   (folder/(state+'.json')).write_text(json.dumps(raw,indent=2))
   if state=='all-native-details-open':
    for ctl in inventory:
     if ctl['kind']!='native-details':continue
     info=pg.locator(ctl['selector']).first.evaluate('''e=>({open:e.open,id:e.id||null,path:e.id?'#'+CSS.escape(e.id):null})''')
     # Raw all-open inventory remains authoritative pending exact independent mapping and actual dialog replay.
     (folder/('detail-'+sha(ctl['state_id'].encode())[:16]+'.json')).write_text(json.dumps({'candidate_commit':args.candidate,'candidate_tree':args.tree,'route':r,'width':390,'state_id':ctl['state_id'],'actual_opened':info['open'],'native_parent_state':'all-native-details-open','ordered_census':[x for x in rows if x.get('detail')==ctl['selector']],'detail_selector':ctl['selector']},indent=2))
  pg.close();print(r, len(rows),flush=True)
 b.close()
