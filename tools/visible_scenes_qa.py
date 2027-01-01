import json,sys,time,http.server,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
local=f"http://127.0.0.1:{server.server_port}"
defs=[{"page":"/history/emma-hale-smith.html","anchor":"elect-lady-right-person","path":"assets/page-art/church-history/emma-study-bg/elect-lady-right-person-bg-20261231.webp","title":"A rural Pennsylvania home - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"elect-lady-pen","path":"assets/page-art/church-history/emma-study-bg/elect-lady-pen-bg-20261231.webp","title":"Writing at Harmony - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"elect-lady-called","path":"assets/page-art/church-history/emma-study-bg/elect-lady-called-bg-20261231.webp","title":"A call to serve - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"hymns-charge","path":"assets/page-art/church-history/emma-study-bg/hymns-charge-bg-20261231.webp","title":"Preparing hymns - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"hymns-book","path":"assets/page-art/church-history/emma-study-bg/hymns-book-bg-20261231.webp","title":"An early hymnbook - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"hymns-lasted","path":"assets/page-art/church-history/emma-study-bg/hymns-lasted-bg-20261231.webp","title":"An early meeting room - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"crossing-separated","path":"assets/page-art/church-history/emma-study-bg/crossing-separated-bg-20261231.webp","title":"A winter journey - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"crossing-ice","path":"assets/page-art/church-history/emma-study-bg/crossing-ice-bg-20261231.webp","title":"A frozen river - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"crossing-words","path":"assets/page-art/church-history/emma-study-bg/crossing-words-bg-20261231.webp","title":"A letter after the crossing - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"relief-seamstress","path":"assets/page-art/church-history/emma-study-bg/relief-seamstress-bg-20261231.webp","title":"Sewing and organizing relief - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"relief-relieved","path":"assets/page-art/church-history/emma-study-bg/relief-relieved-bg-20261231.webp","title":"Practical acts of relief - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"relief-pattern","path":"assets/page-art/church-history/emma-study-bg/relief-pattern-bg-20261231.webp","title":"A record of relief - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"testimony-widow","path":"assets/page-art/church-history/emma-study-bg/testimony-widow-bg-20261231.webp","title":"A household to sustain - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"testimony-marriage","path":"assets/page-art/church-history/emma-study-bg/testimony-marriage-bg-20261231.webp","title":"A full household - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"testimony-path","path":"assets/page-art/church-history/emma-study-bg/testimony-path-bg-20261231.webp","title":"A different path - Study background"},{"page":"/history/emma-hale-smith.html","anchor":"testimony-kept","path":"assets/page-art/church-history/emma-study-bg/testimony-kept-bg-20261231.webp","title":"A quiet witness - Study background"},{"page":"/answers/settle-this-in-your-hearts.html","anchor":"settle-quote-discipleship","path":"assets/page-art/settle-study-bg/settle-quote-discipleship-bg-20261231.webp","title":"The road of discipleship - Study background"},{"page":"/answers/settle-this-in-your-hearts.html","anchor":"settle-quote-mission","path":"assets/page-art/settle-study-bg/settle-quote-mission-bg-20261231.webp","title":"The divine mission - Study background"},{"page":"/answers/settle-this-in-your-hearts.html","anchor":"settle-quote-faith","path":"assets/page-art/settle-study-bg/settle-quote-faith-bg-20261231.webp","title":"Step by step - Study background"},{"page":"/answers/settle-this-in-your-hearts.html","anchor":"settle-quote-book","path":"assets/page-art/settle-study-bg/settle-quote-book-bg-20261231.webp","title":"Come closer through scripture - Study background"},{"page":"/answers/settle-this-in-your-hearts.html","anchor":"settle-quote-heart","path":"assets/page-art/settle-study-bg/settle-quote-heart-bg-20261231.webp","title":"An open heart and mind - Study background"},{"page":"/answers/settle-this-in-your-hearts.html","anchor":"settle-quote-impressions","path":"assets/page-art/settle-study-bg/settle-quote-impressions-bg-20261231.webp","title":"Remembering spiritual moments - Study background"},{"page":"/answers/settle-this-in-your-hearts.html","anchor":"settle-quote-practice","path":"assets/page-art/settle-study-bg/settle-quote-practice-bg-20261231.webp","title":"Practicing faith today - Study background"},{"page":"/answers/settle-this-in-your-hearts.html","anchor":"settle-quote-savior","path":"assets/page-art/settle-study-bg/settle-quote-savior-bg-20261231.webp","title":"Keep Jesus Christ at the center - Study background"},{"page":"/history/emma-winter-crossing.html","anchor":"crossing-separated","path":"assets/page-art/church-history/bg/emma-winter-road-20261231.webp","title":"Winter road - Study background"},{"page":"/history/emma-winter-crossing.html","anchor":"crossing-ice","path":"assets/page-art/church-history/bg/emma-winter-mississippi-20261231.webp","title":"Frozen river - Study background"},{"page":"/art-study/suffer-the-little-children.html","anchor":"children-temple-praise-20261004-study","path":"assets/page-art/art-study/bg/children-ancient-stone-courtyard-20261231.webp","title":"Ancient stone courtyard - Study background"}]
lane=int(sys.argv[1]);rows=[];out=Path('visible-scenes-receipt');out.mkdir(exist_ok=True)
routes=sorted(set(x['page'] for x in defs))
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for path in routes[lane-1::4]:
  checks=[x for x in defs if x['page']==path]
  if path=='/history/emma-hale-smith.html':
   checks += [{'page':path,'anchor':x,'path':None} for x in ['emma-beginnings','emma-pen-family','emma-songs-separation','emma-relief-questions','emma-household','emma-remaining-years']]
  for w,h in [(1366,848),(390,844)]:
   page=browser.new_page(viewport={'width':w,'height':h})
   page.goto(local+path,wait_until='domcontentloaded',timeout=20000);page.evaluate('document.fonts.ready')
   for d in checks:
    row={'path':path,'anchor':d['anchor'],'width':w};loc=page.locator('#'+d['anchor'])
    try:
     loc.scroll_into_view_if_needed(timeout=10000)
     row['style']=loc.evaluate("""e=>{let s=getComputedStyle(e);let r=e.getBoundingClientRect();return {image:s.backgroundImage,size:s.backgroundSize,color:s.color,width:r.width,height:r.height,attachment:s.backgroundAttachment,display:s.display}}""")
     if d['path']:
      row['decoded']=page.evaluate("""async url=>{let i=new Image();i.src=url;await i.decode();return [i.naturalWidth,i.naturalHeight]}""",'/'+d['path'])
      row['pass']=d['path'] in row['style']['image'] and min(row['decoded'])>0
     else:row['pass']='url(' in row['style']['image']
     row['overflow']=page.evaluate('document.documentElement.scrollWidth>innerWidth+1');row['pass']=row['pass'] and not row['overflow']
     # Actual visible top and middle positions of long reading cards, not full-page thumbnails.
     for k,f in enumerate([0,.45] if row['style']['height']>h*1.4 else [0]):
      loc.evaluate("(e,f)=>window.scrollTo(0,Math.max(0,e.getBoundingClientRect().top+scrollY-125+f*(e.getBoundingClientRect().height-500)))",f)
      page.wait_for_timeout(450)
      page.screenshot(path=str(out/f"{d['anchor']}-{w}-{k}.png"))
    except Exception as e:row['pass']=False;row['error']=repr(e)
    print(json.dumps(row),flush=True);rows.append(row)
   page.close()
 browser.close()
json.dump(rows,open(out/'results.json','w'),indent=2)
# Verify additive records in catalog, each exact source anchor supplied and 27 matching new assets.
gallery=json.load(open('art-gallery.json'));arts={a['fullImage']:a for a in gallery['artworks']}
for d in defs:
 a=arts['/'+d['path']]; assert 'Study Backgrounds' in a['categories']; assert any(x.get('sourceHref')==d['page']+'#'+d['anchor'] for x in a['occurrences'])
print('Gallery exact scene additions',len(defs),'overall',len(gallery['artworks']))
if not all(r['pass'] for r in rows):sys.exit(1)
