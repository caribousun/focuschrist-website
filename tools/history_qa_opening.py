import argparse,hashlib,json,http.server,threading,subprocess,urllib.parse,re
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
ap=argparse.ArgumentParser();ap.add_argument('--route',required=True);ap.add_argument('--commit',required=True);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args()
def git(*x):return subprocess.check_output(['git',*x],text=True).strip()
head=git('rev-parse','HEAD');assert head==a.commit or git('rev-list','--parents','-n1',head).split()==[head,a.commit]
tree=git('rev-parse',a.commit+'^{tree}');a.out.mkdir(parents=True,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*x):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{s.server_port}'
rows=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for w,h in [(390,844),(1366,848),(1920,1000)]:
  pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1);err=[];pg.on('pageerror',lambda e:err.append(str(e)));pg.goto(base+a.route,wait_until='domcontentloaded');pg.evaluate('document.fonts.ready');pg.wait_for_timeout(700)
  metrics=pg.evaluate(r"""()=>{const vis=e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';const one=s=>[...document.querySelectorAll(s)].find(vis)||null;const hero=one('.fc-visual-hero'),title=one('.fc-page-intro h1,main h1,h1'),intro=one('.fc-page-intro,.fc-life-opening,.intro'),cta=one('.fc-unified-continue'),nav=one('nav');const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y+scrollY,w:r.width,h:r.height}};const st=(e,p=null)=>{if(!e)return null;let s=getComputedStyle(e,p);return Object.fromEntries(['display','position','height','minHeight','maxHeight','width','aspectRatio','padding','margin','fontFamily','fontSize','fontWeight','lineHeight','textAlign','textShadow','color','backgroundSize','backgroundPosition','borderRadius','overflow','opacity','filter','maskImage','content'].map(k=>[k,s[k]]))};const txt=e=>e?.innerText?.trim()||'';const im=hero&&[...hero.querySelectorAll('img')].find(vis);let ps=hero&&getComputedStyle(hero,'::before'),as=hero&&getComputedStyle(hero,'::after');const art=im?im.currentSrc:ps?.backgroundImage||'';return {hero_presence:!!hero,title_presence:!!title,cta_presence:!!cta,hero_role:hero?.tagName||null,hero:box(hero),title:box(title),intro:box(intro),cta:box(cta),title_text:txt(title),intro_text:txt(intro),cta_text:txt(cta),cta_href:cta?.getAttribute('href')||null,hero_frame_style:st(hero),header_style:st(nav),title_style:st(title),intro_style:st(intro),cta_style:st(cta),fade:{before:ps?.maskImage||'',after:as?.backgroundImage||'',afterOpacity:as?.opacity||'',afterContent:as?.content||''},art_position:ps?.backgroundPosition|| (im&&getComputedStyle(im).objectPosition)||null,actual_art:art,art_viewer_href:hero?.getAttribute('href')||null,alt:hero?.getAttribute('data-full-image-alt')||im?.alt||null,document_height:document.documentElement.scrollHeight}}""")
  full=a.out/f'{w}-viewport.png';pg.screenshot(path=str(full));metrics['screenshot_sha256']=hashlib.sha256(full.read_bytes()).hexdigest();metrics['screenshot_ref']=str(full)
  bottom=max((q['y']+q['h'] for q in (metrics['hero'],metrics['intro'],metrics['title'],metrics['cta']) if q),default=h);crop_box=[0,0,w,min(h,max(1,round(bottom)))];crop=a.out/f'{w}-opening.png'
  with Image.open(full) as im:im.crop(crop_box).save(crop)
  metrics['opening_crop_ref']=str(crop);metrics['opening_crop_sha256']=hashlib.sha256(crop.read_bytes()).hexdigest();metrics['opening_crop_box']=crop_box
  if bottom>h:
   pg.evaluate('(y)=>scrollTo(0,y)',max(0,bottom-h+30));pg.wait_for_timeout(300);f=a.out/f'{w}-opening-lower.png';pg.screenshot(path=str(f));metrics['lower_png_sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
  art=metrics.get('actual_art') or '';m=re.search(r'url\(["\']?([^"\')]+)',art);url=m.group(1) if m else art
  if url.startswith('http'):
   resp=pg.request.get(url);raw=resp.body();metrics['source_sha256']=hashlib.sha256(raw).hexdigest();metrics['responsive_source']=urllib.parse.urlsplit(url).path
   try:
    import io
    with Image.open(io.BytesIO(raw)) as im:metrics['natural_dimensions']=list(im.size)
   except:metrics['natural_dimensions']=None
  else:metrics.update(source_sha256=None,responsive_source=None,natural_dimensions=None)
  metrics.update(route=a.route,width=w,viewport=[w,h],commit=a.commit,tree=tree,capture_kind='actual_native',errors=err);rows.append(metrics);pg.close()
 b.close()
(a.out/'opening.json').write_text(json.dumps(rows,indent=2))
