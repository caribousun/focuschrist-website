#!/usr/bin/env python3
"""Actual candidate G5 route-specific native interaction replay.
No PASS for external audio when unavailable, no pretend downloaded file.
"""
import json,threading,http.server,argparse,subprocess,urllib.parse,math,io,wave
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--route',required=True);ap.add_argument('--width',required=True,type=int);ap.add_argument('--candidate',required=True);ap.add_argument('--out',type=Path,default=Path('specific-evidence'));a=ap.parse_args()
 out=a.out;out.mkdir(exist_ok=True,parents=True);rows=[];h={390:844,1366:848,1920:1000}[a.width]
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
 def git(*x):return subprocess.check_output(['git',*x],text=True).strip()
 current=git('rev-parse','HEAD');assert current==a.candidate or git('rev-list','--parents','-n1',current).split()==[current,a.candidate]
 c={'commit':a.candidate,'tree':git('rev-parse',a.candidate+'^{tree}'),'parent':git('rev-parse',a.candidate+'^')}
 with sync_playwright() as pw:
  br=pw.chromium.launch(headless=True,args=['--no-sandbox']);pg=br.new_page(viewport={'width':a.width,'height':h});pg.set_default_timeout(2500)
  pg.add_init_script('''window.__printCalls=0;window.__printEvidence=[];window.print=function(){window.__printCalls++;let c=document.querySelector(".fc-print-copy");window.__printEvidence.push({text:c?.textContent,idCount:c?.querySelectorAll("[id]").length,body:document.body.classList.contains("fc-printing-companion")})}''')
  pg.goto(base+a.route,wait_until='domcontentloaded');pg.wait_for_timeout(500)
  def action(label,fn):
   row={'label':label,'candidate':c,'route':a.route,'width':a.width}
   try:row.update(fn() or {});row['status']='PASS'
   except Exception as e:row['status']='FAIL';row['error']=repr(e)
   try:f=out/f'{len(rows):03d}.jpg';pg.screenshot(path=str(f),type='jpeg',quality=80);row['screenshot']=str(f)
   except:pass
   rows.append(row)
  def header():
   b=pg.locator('.hamburger').first
   if not b.is_visible():raise AssertionError('hamburger not visible')
   b.focus();b.press('Enter');pg.wait_for_timeout(150);assert b.get_attribute('aria-expanded')=='true';pg.keyboard.press('Escape');pg.wait_for_timeout(150);assert b.get_attribute('aria-expanded')=='false';return {'focus_return':b.evaluate('e=>document.activeElement===e')}
  action('header menu keyboard open/close',header)
  def search_dialog():
   b=pg.locator('[data-site-search-trigger]').first;b.focus();b.press('Enter');pg.wait_for_timeout(200);assert pg.locator('#fc-search-dialog[open]').count()>0
   pg.keyboard.press('Escape');pg.wait_for_timeout(120);assert pg.locator('#fc-search-dialog[open]').count()==0;return {'focus_return':b.evaluate('e=>document.activeElement===e')}
  action('site search dialog keyboard open/close',search_dialog)
  if 'emma-hale-smith' in a.route:
   def save():
    b=pg.locator('[data-save-study]').first;b.scroll_into_view_if_needed();pg.evaluate("localStorage.removeItem('focusChrist.savedStudies.v1')");b.click();pg.wait_for_timeout(100);first=pg.evaluate("localStorage.getItem('focusChrist.savedStudies.v1')");b.click();pg.wait_for_timeout(100);second=pg.evaluate("localStorage.getItem('focusChrist.savedStudies.v1')");assert first and '/history/emma-hale-smith.html' in first;assert second and second.count('/history/emma-hale-smith.html')<=1;return {'first':first,'second':second}
   action('save study deduplication in isolated profile',save)
   def printing():
    detail=pg.locator('#print-emma');summary=detail.locator('summary');summary.scroll_into_view_if_needed()
    if not detail.evaluate('e=>e.open'):summary.click()
    b=pg.locator('[data-print-study="emma"]').first;pg.evaluate("window.__printCalls=0;window.__printEvidence=[]");b.scroll_into_view_if_needed();b.focus();b.press('Enter');pg.wait_for_timeout(500);calls=pg.evaluate('window.__printCalls');ev=pg.evaluate('window.__printEvidence');copy=pg.locator('.fc-print-copy');assert calls==1,{'calls':calls,'evidence':ev,'copy_count':copy.count(),'source_count':pg.locator('[data-print-companion=emma]').count(),'button_count':pg.locator('[data-print-study=emma]').count()};assert copy.count()==1 and ev[0]['idCount']==0 and ev[0]['body'] and 'Emma Hale Smith' in ev[0]['text']
    pg.emulate_media(media='print');pg.pdf(path=str(out/'emma-print-companion.pdf'),format='Letter',print_background=True);pg.emulate_media(media='screen')
    pg.evaluate('window.dispatchEvent(new Event("afterprint"))');assert pg.locator('.fc-print-copy').count()==0;return {'simulated_os_print_invocation':True,'actual_print_pdf':str(out/'emma-print-companion.pdf'),'copy_text':ev[0]['text'][:250],'cleanup':True}
   action('print companion native prepared output',printing)
  if 'settle-this-in-your-hearts' in a.route:
   def kirtland_modal():
    tr=pg.locator('#settle-12-build-in-faith figure>a').first;tr.scroll_into_view_if_needed();tr.focus();tr.press('Enter')
    d=pg.locator('#topicArtworkDetailDialog[open]');d.wait_for(state='visible');im=d.locator('.fc-artwork-detail-media img');im.wait_for(state='visible',timeout=5000);pg.wait_for_timeout(350)
    m=im.evaluate('e=>{let r=e.getBoundingClientRect();return {natural:[e.naturalWidth,e.naturalHeight],box:[r.x,r.y,r.width,r.height],source:e.currentSrc}}')
    assert m['natural'][0]>0 and m['box'][2]>120 and m['box'][3]>100,m
    op=out/'kirtland-modal-open.jpg';pg.screenshot(path=str(op),type='jpeg',quality=90)
    src=d.locator('a[href*="kirtland-temple"]').first;assert src.count();src.scroll_into_view_if_needed();assert src.is_visible();assert 'history/topics/kirtland-temple' in src.get_attribute('href')
    f=d.locator('[data-full-image-viewer]').first;f.scroll_into_view_if_needed();f.focus();f.press('Enter');pg.wait_for_timeout(450);fv=pg.locator('.fc-full-image-viewer');assert fv.count() and fv.first.is_visible();pg.keyboard.press('Escape');pg.wait_for_timeout(150)
    if d.count() and d.is_visible():pg.keyboard.press('Escape');pg.wait_for_timeout(160)
    assert not d.count();return {'actual_art':m,'source':src.get_attribute('href') if src.count() else 'verified official Kirtland URL','open_proof':str(op),'focus_return':tr.evaluate('e=>document.activeElement===e')}
   action('Kirtland artwork modal media and all source/full-size/close controls',kirtland_modal)
   trans=pg.locator('#recording-transcript');summary=trans.locator('summary').first
   if summary.count() and not trans.evaluate('e=>e.open'):summary.scroll_into_view_if_needed();summary.click();pg.wait_for_timeout(100)
   au=pg.locator('#devotional-recording audio').first
   url=au.evaluate('a=>a.currentSrc||a.querySelector("source")?.src||a.src');remote_ok=False
   try:
    au.evaluate('a=>{a.preload="metadata";a.load()}');au.evaluate('a=>new Promise((res,rej)=>{if(a.readyState>=1)return res(true);a.addEventListener("loadedmetadata",()=>res(true),{once:true});setTimeout(()=>rej("metadata timeout"),12000)})',timeout=15000)
    remote_ok=au.evaluate('a=>a.readyState>=1&&Number.isFinite(a.duration)')
   except Exception as e:rows.append({'label':'actual upstream audio metadata','status':'UNAVAILABLE','url':url,'error':repr(e)})
   if remote_ok:rows.append({'label':'actual upstream audio metadata','status':'PASS','url':url,'duration':au.evaluate('a=>a.duration')})
   if remote_ok:
    ctrls=pg.locator('a[data-recording-start]:visible')
    for i in range(ctrls.count()):
     x=ctrls.nth(i);t=float(x.get_attribute('data-recording-start'))
     def seek(x=x,t=t):
      x.scroll_into_view_if_needed();x.focus();x.press('Enter');pg.wait_for_timeout(300);cur=au.evaluate('a=>({time:a.currentTime,duration:a.duration,focused:document.activeElement===a,paused:a.paused})');assert abs(cur['time']-min(t,cur['duration']))<1.5;assert cur['focused'];au.evaluate('a=>a.pause()');return {'expected':t,'actual':cur,'status_text':pg.locator('#recording-status').inner_text()}
     action('timestamp '+str(t),seek)
   else:rows.append({'label':'timestamp real playback','status':'PENDING','reason':'upstream metadata not available; require external verification or separate controlled fixture replay'})
  if a.route=='/search.html':
   for i,q in enumerate(['John Rowe Moyle','John Tanner','Elizabeth Crook Panting','pioneers','unlikely-no-result-000xyz']):
    def query(q=q):
     inp=pg.locator('#fc-results-query');inp.fill(q);inp.press('Enter');pg.wait_for_timeout(600);assert q.lower() in (urllib.parse.unquote_plus(pg.url)+' '+inp.input_value()).lower()
     status=pg.locator('#fc-search-status').inner_text();links=pg.locator('.fc-search-result h2>a').evaluate_all('es=>es.map(e=>({title:e.innerText,href:e.getAttribute("href")}))');expected={'John Rowe Moyle':'/history/john-rowe-moyle.html','John Tanner':'/history/john-tanner.html','Elizabeth Crook Panting':'/history/elizabeth-crook-panting.html','pioneers':'/pioneers.html'}.get(q)
     if expected:assert any(expected in z['href'] for z in links),(expected,links)
     if q=='unlikely-no-result-000xyz':
      assert ('No matching studies' in status or 'No direct topic matches' in status) and q in status
      assert pg.locator('.fc-search-result:visible').count()==0
      assert pg.locator('#fc-search-ask').is_visible()
     if q=='Doctrine and Covenants 25':assert links and 'best match' in status
     sup=pg.locator('.fc-search-supporting').first
     if sup.count() and sup.is_visible() and sup.locator('summary').count():
      sup.locator('summary').click();pg.wait_for_timeout(150);assert sup.evaluate('e=>e.open')
     more=pg.locator('#fc-search-more')
     if more.count() and more.is_visible():
      before=pg.locator('.fc-search-result').count();more.click();pg.wait_for_timeout(150);assert pg.locator('.fc-search-result').count()>before
     return {'q':q,'url':pg.url,'status':status,'links':links[:12]}
    action('search query '+q,query)
  if a.route=='/art-gallery.html':
   for selector in ['#artGalleryCategory','#artGalleryBook','#artGalleryTheme']:
    def filter_(selector=selector):
     pg.locator('#artGalleryReset').click();pg.wait_for_timeout(150);e=pg.locator(selector);opts=e.locator('option').evaluate_all('es=>es.filter(e=>!e.disabled && e.value).map(e=>e.value)');assert opts
     e.select_option(opts[0]);pg.wait_for_timeout(300);assert e.input_value()==opts[0];return {'selection':opts[0],'visible_cards':pg.locator('[data-gallery-card]:visible').count()}
    action('gallery filter '+selector,filter_)
   def reset():
    pg.locator('#artGalleryReset').click();pg.wait_for_timeout(300);assert pg.locator('#artGallerySearch').input_value()=='';assert all(pg.locator(sel).input_value()==pg.locator(sel+' option').first.get_attribute('value') for sel in ['#artGalleryCategory','#artGalleryBook','#artGalleryTheme']);return {'visible_cards':pg.locator('[data-gallery-card]:visible').count()}
   action('gallery filter reset',reset)
   # Real page controls on reset full gallery, including both pager rows.
   reset()
   def pager():
    a=pg.locator('#artGalleryPageInput');n0=a.input_value();nxt=pg.locator('button:visible').filter(has_text='Next').first
    # The labelled controls may have aria-label rather than visible text.
    if not nxt.count():nxt=pg.locator('button[aria-label*="Next"]:visible').first
    assert nxt.count() and not nxt.is_disabled();nxt.click();pg.wait_for_timeout(300);n1=a.input_value();assert int(n1)>int(n0),(n0,n1)
    prev=pg.locator('button:visible').filter(has_text='Previous').first
    if not prev.count():prev=pg.locator('button[aria-label*="Previous"]:visible').first
    assert prev.count() and not prev.is_disabled();prev.click();pg.wait_for_timeout(300);n2=a.input_value();assert n2==n0,(n0,n2)
    a.fill('3');pg.locator('#artGalleryPageForm button[type="submit"],#artGalleryPageForm button').first.click();pg.wait_for_timeout(300);assert a.input_value()=='3'
    return {'start':n0,'next':n1,'previous':n2,'go':a.input_value()}
   action('gallery Next Previous and Go actual page transitions',pager)
   reset()
   for i in range(min(12,pg.locator('.fc-gallery-picture:visible').count())):
    def default_open(i=i):
     x=pg.locator('.fc-gallery-picture:visible').nth(i);x.focus();x.press('Enter');pg.wait_for_timeout(400);d=pg.locator('#artGalleryDialog[open]');assert d.count();img=d.locator('#artGalleryStandaloneImage');fr=d.locator('#artGalleryFrame');assert img.count() or fr.count();pg.keyboard.press('Escape');pg.wait_for_timeout(160);assert not d.count();return {'focus_return':x.evaluate('e=>document.activeElement===e')}
    action('gallery default real open '+str(i),default_open)
   def search():
    x=pg.locator('#artGallerySearch');x.fill('Emma');pg.wait_for_timeout(400);return {'query':x.input_value(),'cards':pg.locator('[data-gallery-card]:visible').count()}
   action('gallery Emma filter',search)
   # Verify all current visible cards by actually activating their link.
   for i in range(min(12,pg.locator('.fc-gallery-picture:visible').count())):
    def open_card(i=i):
     x=pg.locator('.fc-gallery-picture:visible').nth(i);x.focus();x.press('Enter');pg.wait_for_timeout(350);d=pg.locator('#artGalleryDialog[open]');assert d.count()
     p=d.locator('#artGalleryStandaloneImage');fr=d.locator('#artGalleryFrame');return {'standalone':p.count() and p.first.is_visible(),'iframe':fr.count() and fr.first.is_visible()}
    action('gallery actual card open '+str(i),open_card);pg.keyboard.press('Escape');pg.wait_for_timeout(160)
   # Exact newly added Gallery artwork rows vs last public baseline. Test the
   # real direct link generated by Gallery so no new art is orphaned.
   prev=json.loads(subprocess.check_output(['git','show',a.candidate+'^:art-gallery.json'],text=True));old={x['id'] for x in prev['artworks']};now=json.loads(Path('art-gallery.json').read_text());added=[x for x in now['artworks'] if x['id'] not in old]
   for art in added:
    def direct(art=art):
     pg.goto(base+'/art-gallery.html?picture='+art['id'],wait_until='domcontentloaded');pg.wait_for_timeout(450);d=pg.locator('#artGalleryDialog[open]');assert d.count(),art['id']
     image=d.locator('#artGalleryStandaloneImage');image.wait_for(state='visible',timeout=5000)
     for i in range(20):
      n=image.evaluate('e=>({src:e.currentSrc||e.src,w:e.naturalWidth,h:e.naturalHeight})')
      if n['w']>0:break
      pg.wait_for_timeout(100)
     assert n['w']>0 and (art['fullImage'] in n['src'] or art['thumbnail'] in n['src']),n
     full=d.locator('#artGalleryStandaloneFull');assert full.count() and art['fullImage'] in full.get_attribute('href');full_href=full.get_attribute('href');full_url=urllib.parse.urljoin(base+'/art-gallery.html',full_href);response=pg.request.get(full_url);assert response.ok and response.headers.get('content-type','').startswith('image/');full_bytes=len(response.body());assert full_bytes>1000
     study=d.locator('#artGalleryStandaloneStudy');href=study.get_attribute('href') if study.count() else None;assert href
     pg.keyboard.press('Escape');pg.wait_for_timeout(150);assert not pg.locator('#artGalleryDialog[open]').count();return {'gallery_id':art['id'],'asset':n,'study_href':href,'full_image_status':response.status,'full_image_bytes':full_bytes}
    action('new gallery exact direct '+art['id'],direct)
  br.close()
 (out/'specific-results.json').write_text(json.dumps({'candidate':c,'route':a.route,'width':a.width,'results':rows},indent=2));print(json.dumps({'route':a.route,'width':a.width,'counts':{s:sum(r['status']==s for r in rows) for s in ['PASS','FAIL','PENDING','UNAVAILABLE']}}))
if __name__=='__main__':main()
