import json,sys,threading,http.server,urllib.parse,xml.etree.ElementTree as ET,re,io
from pathlib import Path
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),H);threading.Thread(target=server.serve_forever,daemon=True).start();local=f"http://127.0.0.1:{server.server_port}"
sites=[urllib.parse.urlparse(x.text).path for x in ET.parse('sitemap.xml').getroot().iter() if x.tag.endswith('}loc') or x.tag=='loc']
sites=list(dict.fromkeys(sites));lane=int(sys.argv[1]);out=Path('hero-crop-evidence');out.mkdir(exist_ok=True);rows=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for route in sites[lane-1::6]:
  for w,h in [(1920,1000),(1366,848),(390,844)]:
   page=browser.new_page(viewport={'width':w,'height':h});row={'path':route,'width':w}
   try:
    page.goto(local+route,wait_until='domcontentloaded',timeout=30000);page.evaluate('document.fonts.ready');page.wait_for_timeout(350)
    item=page.evaluate("""()=>{let all=[...document.querySelectorAll('a[data-hero-viewer],a.fc-visual-hero,.fc-visual-hero,#emma-companion-hero,header picture,main>header picture,.page-hero,.hero-image,.hero-art')];let e=all.find(e=>{let r=e.getBoundingClientRect();return r.width>200&&r.height>100&&r.top<1500})||null;if(!e)return null;let r=e.getBoundingClientRect(),s=getComputedStyle(e),b=getComputedStyle(e,'::before'),img=e.matches('img')?e:e.querySelector('img'),href=e.closest('a')?.href||e.querySelector('a')?.href||'',src=img?.currentSrc||'';let urls=[...((b.backgroundImage+' '+s.backgroundImage).matchAll(/url\(["']?([^"')]+)["']?\)/g))].map(x=>x[1]);return {selector:e.id||e.className,href,src,urls,w:r.width,h:r.height,top:r.top,fit:img?getComputedStyle(img).objectFit:'',bgSize:b.backgroundSize,position:b.backgroundPosition}}""")
    row['hero']=item
    key=re.sub(r'[^a-zA-Z0-9-]+','_',route or '/')+'-'+str(w)
    png=page.screenshot(type='jpeg',quality=88);shot=Image.open(io.BytesIO(png)).convert('RGB')
    if item:
     candidates=[item['href'],item['src']]+item['urls'];ori=None;source=None
     for u in candidates:
      try:
       path=urllib.parse.unquote(urllib.parse.urlparse(u).path)
       if not re.search(r'\.(webp|png|jpe?g|avif)$',path,re.I):continue
       raw=Path(path.lstrip('/'));ori=Image.open(raw).convert('RGB');source=path;break
      except Exception:continue
     row['source']=source
     if ori:
      row['sourceDimensions']=list(ori.size);row['ratioMismatch']=round((item['w']/item['h'])/(ori.width/ori.height),3)
      # actual viewport next to full original, independent image content is visible; no crop or stretch of original.
      shot.thumbnail((960,650));ori.thumbnail((720,650));board=Image.new('RGB',(shot.width+ori.width+12, max(shot.height,ori.height)+28),'#142f3a');board.paste(shot,(0,28));board.paste(ori,(shot.width+12,28));d=ImageDraw.Draw(board);d.text((5,6),f'Actual {w}px viewport: {route}',fill='white');d.text((shot.width+16,6),'Full source artwork',fill='white');board.save(out/(key+'-compare.jpg'),quality=88)
     else:shot.thumbnail((960,650));shot.save(out/(key+'-viewport.jpg'),quality=88)
    else:shot.thumbnail((960,650));shot.save(out/(key+'-viewport.jpg'),quality=88)
   except Exception as ex:row['error']=repr(ex)
   rows.append(row);page.close()
 browser.close()
json.dump(rows,open(out/'results.json','w'),indent=2)
print('Routes:',len(set(r['path'] for r in rows)),'Views:',len(rows),'hero found:',sum(bool(r.get('hero')) for r in rows),'source direct:',sum(bool(r.get('source')) for r in rows))
