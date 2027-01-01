#!/usr/bin/env python3
"""Native visual evidence capture, NOT an automatic semantic PASS.

Run from exact checked-out website commit: python collect_visual_evidence.py
--lane 1 --lanes 24 --out native-evidence. Full scroll with sticky overlap,
rendered DOM inventory and expanded/control candidates. Reviewers must classify
unclassified surfaces, examine actual frames, source art, and record signoffs.
"""
import argparse,hashlib,io,json,os,re,subprocess,threading,http.server,urllib.parse,xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright

def git(*a):return subprocess.check_output(['git',*a],text=True).strip()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
def ref(path):return {'path':str(path),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}

INVENTORY=r'''()=>{
const vis=e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0};
const sel=e=>e.id?'#'+CSS.escape(e.id):(()=>{let a=[];while(e&&e!==document.body){let p=e.parentElement;if(!p)break;let j=[...p.children].indexOf(e)+1;a.unshift(e.tagName.toLowerCase()+':nth-child('+j+')');e=p}return 'body>'+a.join('>')})();
const assets=e=>{let s=getComputedStyle(e),be=getComputedStyle(e,'::before'),ae=getComputedStyle(e,'::after');return [...(s.backgroundImage+' '+be.backgroundImage+' '+ae.backgroundImage).matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(m=>m[1])};
const direct=e=>[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();
let els=[...document.querySelectorAll('main *,header *,footer *,[role="main"] *')].filter(vis);let out=[];
for(let e of els){let c=e.className?.baseVal||String(e.className||''),s=getComputedStyle(e),r=e.getBoundingClientRect(),text=(e.innerText||'').trim(),tag=e.tagName.toLowerCase(),kind=null;let heading=/^h[1-6]$/.test(tag),control=tag==='button'||tag==='summary'||(tag==='a'&&e.hasAttribute('href'));
if(e.matches('a[data-hero-viewer],.fc-visual-hero,.dc-hero-link,.heroband img,header picture'))kind='hero';
else if(heading)kind='heading';
else if(control)kind='control';
else if(e.matches('figure'))kind='art_panel';
else if(tag==='figcaption')kind='caption';
else if(tag==='blockquote')kind='quote';
else if(/source(s|-panel|-list|-grid)|source-card/i.test(c)&&text.length>30&&!e.closest('a'))kind='source_panel';
else if(/reflect/i.test(c)&&text.length>60&&(assets(e).length||s.borderTopWidth!=='0px'))kind='reflection';
else if(tag==='details'&&text.length>30)kind='disclosure_panel';
else if(e.matches('main>section, [role="main"]>section, main>.fc-section, main>.fc-deep-study'))kind='major_panel';
else if(e.matches('section,article,aside')&&text.length>60)kind='reading';
else if(/reading|panel|study-card|chapter|study-copy|story-part|reading-pair|reading-bridge|reading-moment|companion/i.test(c)&&text.length>60&&(assets(e).length||s.borderTopWidth!=='0px'||direct(e).length>80))kind='reading';
else if((tag==='div'||tag==='p')&&direct(e).length>100&&(s.borderTopWidth!=='0px'||assets(e).length))kind='unclassified';
else if(tag==='img'&&!e.closest('figure')&&r.width>100&&r.height>100)kind='artwork';
if(!kind)continue;
let a=e.matches('a')?e:e.querySelector('a[data-hero-viewer],a[data-full-image-viewer]'),img=e.matches('img')?e:e.querySelector('img');let source_links=kind==='source_panel'?[...e.querySelectorAll('a')].filter(vis).map(a=>{let b=a.getBoundingClientRect();return {selector:sel(a),label:a.innerText.trim(),href:a.href,box:[b.x,b.y+scrollY,b.width,b.height],color:getComputedStyle(a).color}}):[];
let interactive=control||tag==='details'||e.hasAttribute('data-hero-viewer')||e.hasAttribute('data-full-image-viewer')||e.hasAttribute('data-artwork-reference')||e.hasAttribute('aria-haspopup');out.push({id:sel(e),kind,tag,label:text.slice(0,180),is_substantive_heading:heading,role:(tag==='a'||tag==='button')&&/^continue(?:\s*·|$)/i.test(text.trim())?'continue':null,document_box:[r.x,r.y+scrollY,r.width,r.height],interactive,roleName:e.getAttribute('role'),href:a?.href||e.getAttribute('href'),observed_image:img?.currentSrc||null,observed_art_natural_size:img?[img.naturalWidth,img.naturalHeight]:null,own_scene_urls:assets(e),backgroundColor:s.backgroundColor,backgroundSize:s.backgroundSize,backgroundRepeat:s.backgroundRepeat,backgroundPosition:s.backgroundPosition,opacity:s.opacity,filter:s.filter,textShadow:s.textShadow,fontFamily:s.fontFamily,fontSize:s.fontSize,textAlign:s.textAlign,color:s.color,border:s.border,borderRadius:s.borderRadius,padding:s.padding,source_links,source_link_count:source_links.length,states:interactive?['activate','restore']:[]});}
let sticky=[...document.querySelectorAll('body *')].filter(e=>{let s=getComputedStyle(e),r=e.getBoundingClientRect();return (s.position==='fixed'||s.position==='sticky')&&r.top<innerHeight*.65&&r.bottom>0&&r.width>innerWidth*.7&&r.height>10&&vis(e)});return {width:innerWidth,height:innerHeight,scroll_height:document.documentElement.scrollHeight,actual_scroll:scrollY,sticky_header_px:Math.round(Math.max(0,...sticky.map(e=>e.getBoundingClientRect().bottom))),surfaces:out,unclassified_count:out.filter(e=>e.kind==='unclassified').length,overflow:document.documentElement.scrollWidth>innerWidth+1};
}'''

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--lane',type=int,default=1);ap.add_argument('--lanes',type=int,default=1);ap.add_argument('--out',type=Path,default=Path('native-evidence'));ap.add_argument('--routes',type=Path);ap.add_argument('--candidate');ap.add_argument('--public-url');ap.add_argument('--expanded',action='store_true');a=ap.parse_args()
 actual=git('rev-parse','HEAD');candidate=a.candidate or actual
 if not a.public_url and actual!=candidate:
  delta=git('diff','--name-only',candidate,actual).splitlines()
  if git('rev-list','--parents','-n1',actual).split()!=[actual,candidate] or not delta or any(not x.startswith(('.github/workflows/','tools/')) for x in delta):raise SystemExit('Wrong exact Git checkout; only QA runner additions allowed')
 c={'commit':candidate,'tree':git('rev-parse',candidate+'^{tree}'),'parent':git('rev-parse',candidate+'^')}
 if a.routes:routes=json.loads(a.routes.read_text())
 else:routes=list(dict.fromkeys(urllib.parse.urlparse(x.text).path for x in ET.parse('sitemap.xml').getroot().iter() if x.tag.endswith('}loc') or x.tag=='loc'));routes=[x for x in routes if x=='/' or x.endswith('.html')]
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();urlbase=a.public_url or f'http://127.0.0.1:{server.server_port}'
 a.out.mkdir(exist_ok=True,parents=True);result=[]
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
  for path in routes[a.lane-1::a.lanes]:
   for w,h in [(390,844),(1366,848),(1920,1000)]:
    folder=a.out/(re.sub(r'[^a-zA-Z0-9-]+','_',path or '/')+'-'+str(w));folder.mkdir(exist_ok=True)
    pg=browser.new_page(viewport={'width':w,'height':h});errors=[];missing=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('response',lambda r:missing.append({'url':r.url,'status':r.status}) if r.status>=400 and r.url.startswith(urlbase) else None)
    try:
     pg.goto(urlbase+path,wait_until='domcontentloaded',timeout=30000);pg.evaluate('document.fonts.ready');pg.wait_for_timeout(400);
     if a.expanded:
      pg.evaluate("""()=>{document.querySelectorAll('details').forEach(d=>{if(!d.open)d.querySelector(':scope>summary')?.click()})}""");pg.wait_for_timeout(300)
     frames=[];y=0;num=0
     # Actual continuous browser viewport evidence, including sticky overlap.
     while True:
      pg.evaluate('(y)=>window.scrollTo(0,y)',y);pg.wait_for_timeout(180);m=pg.evaluate('''()=>{let occluders=[...document.querySelectorAll('body *')].filter(e=>{let s=getComputedStyle(e),r=e.getBoundingClientRect();return (s.position==='fixed'||s.position==='sticky')&&r.top<innerHeight*.65&&r.bottom>0&&r.width>innerWidth*.7&&r.height>10&&s.visibility!=='hidden'&&s.display!=='none'});return {y:Math.round(scrollY),height:innerHeight,total:document.documentElement.scrollHeight,top_occluded:Math.min(innerHeight-100,Math.max(0,...occluders.map(e=>e.getBoundingClientRect().bottom)))}}''');y=m['y'];f=folder/f'frame-{num:04d}.jpg';pg.screenshot(path=str(f),type='jpeg',quality=80);frames.append({'y':y,'top_occluded_px':m['top_occluded'],'image':ref(f),'status':'PENDING','reviewer':'visual_history'});num+=1
      if y+h>=m['total']-2:break
      if num>250:raise Exception('page walk exceeded 250 frames; split manually, not a pass')
      y=min(y+max(70,h-max(150,m['top_occluded']+60)),m['total']-h)
     pg.evaluate('window.scrollTo(0,0)');pg.wait_for_timeout(200);inv=pg.evaluate(INVENTORY);inv['sticky_header_px']=max(inv['sticky_header_px'],max(f['top_occluded_px'] for f in frames));inv.update(candidate=c,route=path,engine='chromium',complete=False,surface_count=len(inv['surfaces']),frames=frames,console_errors=errors,missing_resources=missing,classification_status='PENDING REVIEW',state='all-native-details-open' if a.expanded else 'base');(folder/'native.json').write_text(json.dumps(inv,indent=2));result.append({'route':path,'width':w,'frames':len(frames),'surfaces':len(inv['surfaces']),'unclassified':inv['unclassified_count']})
    except Exception as e:result.append({'route':path,'width':w,'error':repr(e)});(folder/'error.json').write_text(json.dumps(result[-1]))
    finally:pg.close()
  browser.close()
 (a.out/'summary.json').write_text(json.dumps(result,indent=2));print(json.dumps(result));return 0
if __name__=='__main__':main()
