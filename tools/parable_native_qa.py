#!/usr/bin/env python3
"""Exact-candidate native parable evidence runner. No publication or site edits.

Run from QA-only child checkout with candidate/approved Git history available.
Use prior collect_visual_evidence.py and native_reading_census.py separately for
complete semantic inventory and actual line cadence; this runner adds baseline
opening/selected asset, continuous expanded scroll and actual gallery controls.
"""
import argparse,hashlib,http.server,io,json,mimetypes,os,re,subprocess,threading,urllib.parse,xml.etree.ElementTree as ET
from functools import lru_cache
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

WHS=((390,844),(1366,848),(1920,1000))
def g(*args):return subprocess.check_output(['git',*args]).decode().strip()
def hashbytes(b):return hashlib.sha256(b).hexdigest()
def snap(pg,name):
 pg.screenshot(path=str(name),type='png');return {'path':str(name),'sha256':hashbytes(name.read_bytes())}
def save(name,obj):name.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
@lru_cache(maxsize=144)
def old_blob(commit,path):
 r=subprocess.run(['git','show',commit+':'+path],capture_output=True)
 return r.stdout if r.returncode==0 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*x):pass
 def end_headers(self):
  self.send_header('Cache-Control','no-store');super().end_headers()
def old_handler(commit):
 class Handler(http.server.BaseHTTPRequestHandler):
  def log_message(self,*x):pass
  def do_GET(self):
   path=urllib.parse.unquote(urllib.parse.urlsplit(self.path).path).lstrip('/') or 'index.html'
   if '..' in path.split('/') or path.startswith('.git/'):self.send_error(404);return
   raw=old_blob(commit,path)
   if raw is None:self.send_error(404);return
   self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(path)[0] or 'application/octet-stream');self.send_header('Content-Length',str(len(raw)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(raw)
 return Handler
def serve(handler):
 s=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler);threading.Thread(target=s.serve_forever,daemon=True).start();return s,'http://127.0.0.1:'+str(s.server_port)
def pathof(s):return urllib.parse.urlsplit(s or '').path

OPEN=r"""()=>{const el=document.querySelector('a[data-hero-viewer]'),intro=document.querySelector('.fc-page-intro'),h1=document.querySelector('h1'),p=intro?.querySelector('.fc-page-intro-copy'),cta=intro?.querySelector('.fc-unified-continue'),header=document.querySelector('header.fc-topic-opening')||el?.parentElement,rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y+scrollY,w:r.width,h:r.height}},sty=(e,ps,keys)=>{if(!e)return null;const s=getComputedStyle(e,ps);return Object.fromEntries(keys.map(k=>[k,s.getPropertyValue(k)]))},text=e=>e?.innerText.trim().replace(/\s+/g,' ')||'',basekeys=['display','visibility','opacity','position','width','height','min-height','max-height','padding','margin','border-radius','font-family','font-size','font-weight','line-height','color','text-align','transform','overflow'],layerkeys=['display','visibility','opacity','position','width','height','inset','background-size','background-position','background-repeat','transform','mask-image','-webkit-mask-image','filter','content'],layers=el?[el.querySelector('picture img')?.currentSrc,el.querySelector('img')?.currentSrc,...['','::before','::after'].flatMap(ps=>Array.from((getComputedStyle(el,ps||null).backgroundImage||'').matchAll(/url\(["']?([^"')]+)["']?\)/g)).map(m=>m[1]))].filter(Boolean):[];return {hero_presence:!!el,title_presence:!!h1,cta_presence:!!cta,hero:rect(el),title:rect(h1),intro:rect(intro),cta:rect(cta),hero_role:el?.getAttribute('role')||el?.tagName||null,title_text:text(h1),intro_text:text(p),cta_text:text(cta),cta_href:cta?.getAttribute('href')||null,hero_frame_style:sty(el,null,basekeys),header_style:sty(header,null,basekeys),title_style:sty(h1,null,basekeys),intro_style:sty(p,null,basekeys),cta_style:sty(cta,null,basekeys),fade:{before:sty(el,'::before',layerkeys),after:sty(el,'::after',layerkeys),after_background:el?getComputedStyle(el,'::after').backgroundImage.replace(/url\([^)]*\)/g,'url(ART)'):null},art_position:sty(el,'::before',['background-position','background-size']),art_viewer_href:el?.getAttribute('href')||null,alt:el?.getAttribute('data-full-image-alt')||null,actual_srcs:[...new Set(layers)],viewport:[innerWidth,innerHeight],overflow:document.documentElement.scrollWidth>innerWidth+1,details:[...document.querySelectorAll('main details')].map((d,i)=>({i,open:d.open,summary:d.querySelector(':scope>summary')?.innerText||''}))}}"""
INV=r"""()=>{const visible=e=>{if(!e||!e.getClientRects().length)return false;for(let n=e;n&&n.nodeType===1;n=n.parentElement){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0)return false;if(n.tagName==='DETAILS'&&!n.open&&!e.closest('summary'))return false;}const b=e.getBoundingClientRect();return b.width>1&&b.height>1;},sel=e=>{if(e.id)return '#'+CSS.escape(e.id);let a=[];while(e&&e!==document.body){const p=e.parentElement;if(!p)break;a.unshift(e.tagName.toLowerCase()+':nth-child('+([...p.children].indexOf(e)+1)+')');e=p}return 'body>'+a.join('>')},box=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y+scrollY,w:r.width,h:r.height}},lines=e=>{const ys=[];const t=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);while(t.nextNode()){const n=t.currentNode;if(!n.textContent.trim())continue;const r=document.createRange();r.selectNodeContents(n);for(const b of r.getClientRects())if(b.width>0&&b.height>0&&!ys.some(v=>Math.abs(v-b.top)<3))ys.push(b.top)}return ys.length};return [...document.querySelectorAll('main p,main figure,main h2,main h3,main img')].filter(e=>!(e.tagName==='IMG'&&e.closest('figure'))).map(e=>{const kind=e.tagName==='FIGURE'||e.tagName==='IMG'?'foreground-candidate':e.tagName==='P'?'p':'heading';const i=kind==='foreground-candidate'?(e.tagName==='IMG'?e:e.querySelector('img')):null;if(kind==='foreground-candidate'&&!i)return null;const t=e.innerText?.replace(/\s+/g,' ').trim()||'';return{event_id:sel(e),kind,visible:visible(i||e),doc_box:box(i||e),context:e.closest('section')?.id||null,detail:e.closest('details')?sel(e.closest('details')):null,text:kind==='foreground-candidate'?null:t,words:kind==='p'?t.split(/\s+/).filter(Boolean).length:null,phone_text_lines:kind==='p'?lines(e):null,phone_text_height:kind==='p'?box(e).h:null,actual_src:i?.currentSrc||null,natural_width:i?.naturalWidth||null,natural_height:i?.naturalHeight||null,exclusion:e.closest('figcaption,nav,footer,#continue-study,#all-studies,#sources,.jj-directory,.jj-chapter-controls,.fc-page-intro')?'caption/nav/utility':i?.getAttribute('aria-hidden')==='true'?'decorative':null}}).filter(Boolean).sort((a,b)=>a.doc_box.y-b.doc_box.y)}"""
IMG=r"""d=>{let i=[...d.querySelectorAll('img')].find(i=>i.complete&&i.naturalWidth>0&&!i.hidden&&i.getBoundingClientRect().width>5&&i.getBoundingClientRect().height>5);if(!i)return null;let b=i.getBoundingClientRect(),s=getComputedStyle(i);return{src:i.currentSrc||i.src,natural:[i.naturalWidth,i.naturalHeight],box:{x:b.x,y:b.y,w:b.width,h:b.height},objectFit:s.objectFit,visible:s.display!=='none'&&s.visibility!=='hidden',download:d.querySelector('a[download]')?.href||null,feedback_hidden:d.querySelector('.fc-full-image-feedback')?.hidden??null}}"""
def finish(pg):
 pg.evaluate("document.fonts.ready");pg.wait_for_timeout(300)
def measure(pg,url,folder,tag,commit,tree):
 pg.goto(url,wait_until='domcontentloaded',timeout=60000);finish(pg)
 pg.wait_for_timeout(350)
 data=pg.evaluate(OPEN);data.update(commit=commit,tree=tree,capture_kind='actual_native')
 layers=[]
 for url1 in data.pop('actual_srcs'):
  if urllib.parse.urlsplit(url1).hostname!='127.0.0.1':continue
  response=pg.request.get(url1);assert response.ok,(url1,response.status)
  raw=response.body();layers.append({'path':pathof(url1).lstrip('/'),'sha256':hashbytes(raw),'dimensions':list(Image.open(io.BytesIO(raw)).size)})
 data['actual_art_layers']=layers
 if data['hero_presence']:
  assert layers,'hero has no actual source layers';data['responsive_source']='/'+layers[0]['path'];data['source_sha256']=layers[0]['sha256'];data['natural_dimensions']=layers[0]['dimensions']
 else:data.update(responsive_source=None,source_sha256=None,natural_dimensions=None)
 data['resolved_runtime_source']=pg.locator('a[data-hero-viewer]').first.evaluate("e=>window.fcHeroImageSource?window.fcHeroImageSource(e):e.href") if data['hero_presence'] else None
 f=folder/(tag+'-opening.png');r=snap(pg,f);data['screenshot_ref']=r['path'];data['screenshot_sha256']=r['sha256'];data['opening_crop_ref']=r['path'];data['opening_crop_sha256']=r['sha256'];data['opening_crop_box']=[0,0,*data['viewport']]
 return data
def delta(x,y):
 fields=['hero','title','intro','cta']
 changes=[]
 for k in fields:
  a,b=x[k],y[k]
  if a is None or b is None:
   if a!=b:changes.append(k)
  elif any(abs(a[z]-b[z])>2 for z in ('x','y','w','h')):changes.append(k)
 for k in ['hero_presence','title_presence','cta_presence','hero_role','title_text','intro_text','cta_text','cta_href','fade','hero_frame_style','header_style','title_style','intro_style','cta_style']:
  if x[k]!=y[k]:changes.append(k)
 return changes
def loadwait(pg):
 pg.wait_for_function("()=>{const d=[...document.querySelectorAll('dialog[open]')].at(-1),i=[...d?.querySelectorAll('img')||[]].find(i=>i.complete&&i.naturalWidth>0&&!i.hidden&&i.getBoundingClientRect().height>5);return !!i&&(!d.querySelector('.fc-full-image-feedback')||d.querySelector('.fc-full-image-feedback').hidden)}",timeout=12000)
 d=pg.locator('dialog[open]').last;res=d.evaluate(IMG);assert res and res['visible'];return d,res
def close(pg):
 for _ in range(5):
  if not pg.locator('dialog[open]').count():return
  pg.keyboard.press('Escape');pg.wait_for_timeout(180)
 assert not pg.locator('dialog[open]').count(),'dialog remained open'
def artworks(pg,folder,opening):
 inventory=pg.evaluate("""()=>{let n=0;return [...document.querySelectorAll('a[data-hero-viewer], main figure>a[aria-haspopup="dialog"],main figure>a[data-full-image-viewer],main a[data-topic-artwork-detail]')].filter(e=>{let r=e.getBoundingClientRect();return r.width>1&&r.height>1}).filter((e,i,a)=>a.indexOf(e)===i).map(e=>{e.dataset.fcQaArt=String(++n);return {selector:'[data-fc-qa-art="'+n+'"]',id:e.closest('figure')?.id||e.closest('section')?.id||'hero',is_hero:e.hasAttribute('data-hero-viewer'),href:e.href,label:e.getAttribute('aria-label')}})}""")
 rows=[]
 for n,rec in enumerate(inventory):
  row={**rec,'status':'FAIL'}
  try:
   close(pg);a=pg.locator(rec['selector']);a.scroll_into_view_if_needed();a.focus();a.press('Enter')
   d,im=loadwait(pg);row['detail']=im;row['detail_proof']=snap(pg,folder/f'art-{n:03d}-detail.png')
   expected=pathof(opening.get('resolved_runtime_source')) if rec['is_hero'] else pathof(rec['href'])
   # Inline details may intentionally use a thumbnail for detail, while full-size must match original exactly.
   if rec['is_hero']:assert pathof(im['src'])==expected,(expected,im['src'])
   full=d.locator('[data-full-image-viewer]').first
   if full.count() and full.is_visible():
    full.focus();full.press('Enter');d,im=loadwait(pg)
   else:assert d.evaluate("e=>e.classList.contains('fc-full-image-viewer')"),'full-size action absent'
   row['full']=im;row['full_proof']=snap(pg,folder/f'art-{n:03d}-full.png');assert pathof(im['src'])==expected,(expected,im)
   if rec['is_hero']:
    # Hero detail/full selection must match the actual displayed layer, not merely its own href.
    shown=pathof(im['src']);shown_paths=['/'+a['path'] for a in opening['actual_art_layers']];same_family=lambda p:re.sub(r'-(?:960|480|full)(?=\\.webp$)','',p);row['hero_selected_exact']=shown in shown_paths;row['hero_source_family_match']=any(same_family(p)==same_family(shown) for p in shown_paths);assert row['hero_selected_exact'] or row['hero_source_family_match'],('visible hero and full viewer mismatch',shown_paths,shown)
    opt=d.locator('select[aria-label="Image version"]')
    supplied=a.evaluate("e=>window.fcHeroImageOptions?window.fcHeroImageOptions(e):[]");expected_opts=list(dict.fromkeys(pathof(x['src']) for x in supplied));row['declared_versions']=supplied
    if len(expected_opts)>1:assert opt.count() and opt.is_visible(),'required responsive version selector missing'
    if opt.count() and opt.is_visible():
     opts=opt.locator('option').evaluate_all("a=>a.map(x=>({value:x.value,label:x.textContent}))")
     assert {pathof(x['value']) for x in opts}==set(expected_opts),'wrong available hero versions'
     row['versions']=[]
     for i,version in enumerate(opts):
      opt.select_option(version['value']);d,actual=loadwait(pg)
      pg.wait_for_function("(u)=>{let d=document.querySelector('dialog.fc-full-image-viewer[open]'),i=d?.querySelector('img');return i&&i.complete&&i.naturalWidth>0&&!i.hidden&&i.currentSrc===u&&d.querySelector('.fc-full-image-feedback').hidden}",arg=version['value'],timeout=12000)
      actual=d.evaluate(IMG);assert pathof(actual['src'])==pathof(version['value']);assert pathof(actual['download'])==pathof(version['value'])
      row['versions'].append({**version,'actual':actual,'proof':snap(pg,folder/f'art-{n:03d}-version-{i}.png')})
   close(pg);assert a.evaluate('e=>e===document.activeElement'),'focus did not return';row['status']='PASS';row['focus_return']=True
  except Exception as e:
   row['error']=repr(e);row['failure_proof']=snap(pg,folder/f'art-{n:03d}-FAIL.png')
   try:close(pg)
   except:pass
  rows.append(row)
 return rows
def walk(pg,folder,tag,w,h):
 pg.evaluate('scrollTo(0,0)');pg.wait_for_timeout(120);out=[];y=0
 for i in range(300):
  pg.evaluate('(v)=>scrollTo(0,v)',y);pg.wait_for_timeout(180)
  pg.evaluate("""async()=>{const imgs=[...document.images].filter(i=>{let r=i.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0});await Promise.race([Promise.allSettled(imgs.map(i=>i.decode())),new Promise(r=>setTimeout(r,1000))])}""")
  m=pg.evaluate("""()=>{let a=[...document.querySelectorAll('body *')].filter(e=>{let s=getComputedStyle(e),r=e.getBoundingClientRect();return(s.position==='fixed'||s.position==='sticky')&&r.top<innerHeight*.65&&r.bottom>0&&r.width>innerWidth*.7&&r.height>10&&s.visibility!=='hidden'&&s.display!=='none'});return{y:Math.round(scrollY),total:document.documentElement.scrollHeight,occlusion:Math.min(innerHeight-100,Math.max(0,...a.map(e=>e.getBoundingClientRect().bottom)))}}""")
  out.append({**m,'image':snap(pg,folder/f'{tag}-{i:04d}.png')})
  if m['y']+h>=m['total']-2:break
  y=min(m['total']-h,m['y']+max(70,h-max(150,m['occlusion']+60)))
 else:raise RuntimeError('unwalked remainder')
 pg.evaluate('scrollTo(0,0)');return out
def raw_census(pg,folder,tag,route,w,candidate,tree):
 rows=pg.evaluate(INV)
 for i,q in enumerate(rows):
  q['stable_selector']=q['event_id'];q['dom_index']=i;q['proposed_exclusion']=q.pop('exclusion') or ''
  if q.get('actual_src') and urllib.parse.urlsplit(q['actual_src']).hostname=='127.0.0.1':
   r=pg.request.get(q['actual_src']);assert r.ok;q['source_sha256']=hashbytes(r.body())
  q['identity_sha256']=hashbytes(json.dumps(q,sort_keys=True,separators=(',',':')).encode())
 result={'candidate_commit':candidate,'candidate_tree':tree,'route':route,'width':w,'state':tag,'ordered_census':rows,'paragraph_census':[q for q in rows if q['kind']=='p']}
 save(folder/(tag+'.json'),result);return rows

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True);ap.add_argument('--tree',required=True);ap.add_argument('--baseline-map',type=Path,required=True);ap.add_argument('--lane',type=int,required=True);ap.add_argument('--lanes',type=int,default=23);ap.add_argument('--out',type=Path,required=True);args=ap.parse_args()
 head=g('rev-parse','HEAD');assert head==args.candidate or g('rev-list','--parents','-n1',head).split()==[head,args.candidate]
 assert g('rev-parse',args.candidate+'^{tree}')==args.tree
 if head!=args.candidate:assert all(s.startswith(('tools/','.github/workflows/')) for s in g('diff','--name-only',args.candidate,head).splitlines())
 route_map=json.loads(args.baseline_map.read_text());routes=sorted({urllib.parse.urlsplit(x.text).path for x in ET.parse('sitemap.xml').iter() if x.tag.endswith('}loc') and x.text and '/jesus-christ/parables/' in x.text and x.text.endswith('.html')});assert len(routes)==69
 assert all(r in route_map for r in routes)
 for r in routes:assert g('rev-parse',route_map[r]['commit']+'^{tree}')==route_map[r]['tree']
 args.out.mkdir(parents=True,exist_ok=True);srv,base=serve(Quiet);servers={c:serve(old_handler(c))[1] for c in {route_map[r]['commit'] for r in routes}}
 results=[]
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,args=['--no-sandbox'])
  for r in routes[args.lane-1::args.lanes]:
   for w,h in WHS:
    folder=args.out/(r.strip('/').replace('/','_')+'-'+str(w));folder.mkdir()
    row={'candidate_commit':args.candidate,'candidate_tree':args.tree,'route':r,'width':w,'height':h}
    current=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1);old=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
    errors=[];missing=[];current.on('pageerror',lambda e:errors.append(str(e)));current.on('response',lambda x:missing.append({'url':x.url,'status':x.status}) if x.status>=400 and x.url.startswith(base) else None)
    try:
     bc=route_map[r];a=measure(old,servers[bc['commit']]+r,folder,'approved',bc['commit'],bc['tree']);old.close()
     z=measure(current,base+r,folder,'candidate',args.candidate,args.tree);a.update(route=r,width=w);z.update(route=r,width=w)
     row['approved']=a;row['native']=z;row['opening_layout_delta']=delta(a,z)
     row['base_frames']=walk(current,folder,'base',w,h);row['base_census']=raw_census(current,folder,'base-census',r,w,args.candidate,args.tree)
     row['artwork']=artworks(current,folder,z)
     current.goto(base+r,wait_until='domcontentloaded');finish(current)
     controls=current.locator('main details>summary');opened=[]
     for i in range(controls.count()):
      c=controls.nth(i)
      if c.is_visible() and not c.evaluate('e=>e.parentElement.open'):
       c.scroll_into_view_if_needed();c.focus();c.press('Enter');assert c.evaluate('e=>e.parentElement.open');opened.append(i)
     row['opened_details']=opened;row['expanded_frames']=walk(current,folder,'expanded',w,h) if opened else []
     row['expanded_census']=raw_census(current,folder,'expanded-census',r,w,args.candidate,args.tree)
     row['console_errors']=errors;row['missing_resources']=missing;row['status']='PASS' if not row['opening_layout_delta'] and all(x['status']=='PASS' for x in row['artwork']) and not errors and not missing and not z['overflow'] else 'FAIL'
    except Exception as e:row['status']='FAIL';row['error']=repr(e);row['failure_proof']=snap(current,folder/'FAIL.png')
    finally:
     try:old.close()
     except:pass
     current.close()
    save(folder/'native-qa.json',row);results.append({'route':r,'width':w,'status':row['status'],'opening_layout_delta':row.get('opening_layout_delta'),'artwork_count':len(row.get('artwork',[])),'base_frames':len(row.get('base_frames',[])),'expanded_frames':len(row.get('expanded_frames',[])),'error':row.get('error')})
    print(results[-1],flush=True)
  b.close()
 save(args.out/'summary.json',results)
if __name__=='__main__':main()
