"""Actual candidate source/related/hero/reading control checks, every parable viewport."""
import argparse,threading,http.server,subprocess,json,urllib.parse,xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--lane',type=int,required=True);p.add_argument('--lanes',type=int,default=23);p.add_argument('--candidate',required=True);p.add_argument('--out',type=Path,default=Path('hero-functional'));a=p.parse_args();a.out.mkdir(exist_ok=True,parents=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{s.server_port}'
paths=[urllib.parse.urlparse(x.text).path for x in ET.parse('sitemap.xml').getroot().iter() if x.tag.endswith('}loc') and '/jesus-christ/parables/' in x.text and x.text.endswith('.html')]
assert len(paths)==69
rows=[]
with sync_playwright() as pw:
 br=pw.chromium.launch(headless=True)
 for route in paths[a.lane-1::a.lanes]:
  for w,h in [(390,844),(1366,848),(1920,1000)]:
   context=br.new_context(viewport={'width':w,'height':h})
   # Navigation is actual; for external source links only, a controlled route
   # supplies an empty local response, not a claim about remote page contents.
   context.route('https://www.churchofjesuschrist.org/**',lambda r:r.fulfill(status=200,body='source link verified; remote content not fetched',content_type='text/plain'))
   pg=context.new_page();pg.set_default_timeout(5000)
   def reset():
    pg.goto(base+route,wait_until='domcontentloaded');pg.evaluate('document.fonts.ready');pg.wait_for_timeout(250)
   reset();pg.evaluate("""async()=>{for(const img of document.querySelectorAll('main img[loading=lazy]')){img.loading='eager';}await Promise.race([Promise.allSettled([...document.querySelectorAll('main img')].map(i=>i.decode())),new Promise(r=>setTimeout(r,2400))])}""")
   def record(kind,ident,fn):
    item={'route':route,'width':w,'kind':kind,'id':ident}
    try:item.update(fn() or {});item['status']='PASS'
    except Exception as e:item['status']='FAIL';item['error']=repr(e)
    rows.append(item)
    if item['status']=='FAIL':pg.screenshot(path=str(a.out/f'FAIL-{len(rows)}.jpg'))
    (a.out/'results.json').write_text(json.dumps({'candidate':a.candidate,'rows':rows},indent=2))
   def close():
    for _ in range(4):
     if not pg.locator('dialog[open]').count():break
     pg.keyboard.press('Escape');pg.wait_for_timeout(150)
    assert not pg.locator('dialog[open]').count()
   def artwork(sel):
    l=pg.locator(sel).first;l.scroll_into_view_if_needed();l.focus();l.press('Enter');d=pg.locator('dialog[open]').last;d.wait_for(state='visible')
    im=d.locator('img').first;im.wait_for(state='visible',timeout=7000);pg.wait_for_function("()=>[...document.querySelectorAll('dialog[open] img')].some(i=>i.complete&&i.naturalWidth>0&&!i.hidden&&i.getBoundingClientRect().height>5)",timeout=10000)
    actual=im.evaluate("i=>({src:i.currentSrc,natural:[i.naturalWidth,i.naturalHeight],width:i.getBoundingClientRect().width,height:i.getBoundingClientRect().height})")
    assert actual['natural'][0]>0 and actual['height']>5
    full=d.locator('[data-full-image-viewer]').first
    if full.count() and full.is_visible():
     full.scroll_into_view_if_needed();full.focus();full.press('Enter')
     f=pg.locator('dialog.fc-full-image-viewer[open]');f.wait_for();pg.wait_for_function("""()=>{let d=document.querySelector('dialog.fc-full-image-viewer[open]'),i=d?.querySelector('img');return i&&i.complete&&i.naturalWidth>0&&!i.hidden&&d.querySelector('.fc-full-image-feedback').hidden}""",timeout=10000)
    close();assert l.evaluate('e=>e===document.activeElement'),'focus did not return'
    return {'asset':actual,'focus_return':True}
   def menus():
    l=pg.locator('.hamburger').first;l.focus();l.press('Enter');assert l.get_attribute('aria-expanded')=='true';pg.keyboard.press('Escape');pg.wait_for_timeout(120);assert l.get_attribute('aria-expanded')=='false';return {'focus_return':l.evaluate('e=>e===document.activeElement')}
   def search():
    l=pg.locator('[data-site-search-trigger]').first;l.focus();l.press('Enter');pg.locator('#fc-search-dialog[open]').wait_for();close();assert l.evaluate('e=>e===document.activeElement');return {'focus_return':True}
   record('nav-menu','hamburger',menus)
   record('site-search','search',search)
   hero=pg.locator('a[data-hero-viewer]').first
   if hero.count():record('artwork','hero',lambda:artwork('a[data-hero-viewer]'))
   pg.evaluate('window.scrollTo(0,0)');pg.wait_for_timeout(100)
   # Capture exact actual IDs, href and selector before activation.
   inventory=pg.evaluate("""()=>{let sel=e=>e.id?'#'+CSS.escape(e.id):(()=>{let a=[];while(e&&e!==document.body){let p=e.parentElement;if(!p)break;a.unshift(e.tagName.toLowerCase()+':nth-child('+([...p.children].indexOf(e)+1)+')');e=p}return 'body>'+a.join('>')})();return [...document.querySelectorAll('.fc-unified-continue, main a[href^="#"],main #sources .jj-source-list>li>a,main .jj-directory a.jj-card,main a.fc-inline-scripture,main figure>a[aria-haspopup="dialog"],main a[data-full-image-viewer],main a[data-topic-artwork-detail]')].filter(e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.display!=='none'&&s.visibility!=='hidden'}).map(e=>({id:sel(e),href:e.getAttribute('href'),absolute:e.href,label:(e.getAttribute('aria-label')||e.innerText||'').trim(),kind:e.matches('main figure>a[aria-haspopup="dialog"],main a[data-full-image-viewer],main a[data-topic-artwork-detail]')?'artwork':e.matches('a.fc-inline-scripture')?'scripture':e.matches('main #sources .jj-source-list>li>a')?'source':e.matches('.fc-unified-continue,main a[href^="#"]')?'anchor':'directory'}))}""")
   for e in inventory:
    ident=e['id'];kind=e['kind']
    def action(e=e,kind=kind):
     l=pg.locator(e['id']).first;assert l.count();l.scroll_into_view_if_needed();l.focus()
     if kind=='artwork':return artwork(e['id'])
     if kind=='scripture':
      l.press('Enter');d=pg.locator('#fc-scripture-reader[open]');d.wait_for();assert pg.locator('#fc-scripture-title').inner_text().strip();close();return {'actual_title':e['label'],'focus_return':l.evaluate('e=>document.activeElement===e')}
     if kind=='anchor':
      l.press('Enter');frag=urllib.parse.urlsplit(e['absolute']).fragment
      pg.wait_for_function('(f)=>decodeURIComponent(location.hash.slice(1))===decodeURIComponent(f)',arg=frag)
      target=pg.locator('[id='+json.dumps(urllib.parse.unquote(frag))+']').first;assert target.count()
      return {'href':e['absolute'],'fragment':frag}
     if kind=='source':
      expected=e['absolute']
      # Scripture script may turn a source pill into a real popup.
      if l.get_attribute('class') and 'fc-inline-scripture' in l.get_attribute('class'):
       l.press('Enter');pg.locator('#fc-scripture-reader[open]').wait_for();close();return {'href':expected,'actual_scripture_popup':True,'focus_return':l.evaluate('e=>document.activeElement===e')}
      if urllib.parse.urlsplit(expected).hostname=='www.churchofjesuschrist.org':
       with pg.expect_popup(timeout=8000) as q:l.press('Enter')
       pop=q.value;pop.wait_for_load_state('domcontentloaded');actual=pop.url;pop.close()
       assert actual==expected or urllib.parse.urlsplit(actual)._replace(fragment='')==urllib.parse.urlsplit(expected)._replace(fragment=''),(expected,actual)
       return {'href':expected,'actual_popup_destination':actual,'controlled_external_response':True}
     expected=e['absolute'];l.press('Enter');pg.wait_for_url(expected,timeout=8000);pg.wait_for_load_state('domcontentloaded');actual=pg.url;assert actual==expected,(actual,expected);reset();return {'href':expected,'actual_destination':actual}
    record(kind,ident,action)
    if pg.url.split('#')[0]!=base+route:reset()
    if pg.locator('dialog[open]').count():close()
   f=pg.locator('[data-focuschrist-back-to-top]').first
   if f.count() and f.is_visible():
    def back():
     f.scroll_into_view_if_needed();f.focus();f.press('Enter');pg.wait_for_function('()=>scrollY<=4',timeout=12000);return {'scroll_y':pg.evaluate('scrollY')}
    record('back-to-top','footer',back)
   context.close()
 br.close()
print(json.dumps({'candidate':a.candidate,'route_views':len({(x['route'],x['width']) for x in rows}),'pass':sum(x['status']=='PASS' for x in rows),'fail':sum(x['status']=='FAIL' for x in rows)}))
