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
    pg.evaluate("window.__printCalls=0;window.print=()=>{window.__printCalls++}");b=pg.locator('[data-print-study="emma"]').first;b.click();pg.wait_for_timeout(400);calls=pg.evaluate('window.__printCalls');copy=pg.locator('.fc-print-copy');text=copy.text_content()[:250] if copy.count() else '';assert calls==1,{'calls':calls,'copy_count':copy.count(),'source_count':pg.locator('[data-print-companion=emma]').count(),'button_count':pg.locator('[data-print-study=emma]').count(),'button_connected':b.evaluate('e=>e.isConnected')};assert copy.count()==1 and text;pg.evaluate('window.dispatchEvent(new Event("afterprint"))');assert pg.locator('.fc-print-copy').count()==0;return {'simulated_os_print_invocation':True,'copy_text':text,'cleanup':True}
   action('print companion native prepared output',printing)
  if 'settle-this-in-your-hearts' in a.route:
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
   for i,q in enumerate(['Emma Hale Smith','Settle This in Your Hearts','Doctrine and Covenants 25','unlikely-no-result-000xyz']):
    def query(q=q):
     inp=pg.locator('#fc-results-query');inp.fill(q);inp.press('Enter');pg.wait_for_timeout(600);assert q.lower() in (urllib.parse.unquote_plus(pg.url)+' '+inp.input_value()).lower()
     return {'q':q,'url':pg.url,'result_heading':pg.locator('main').inner_text()[:300]}
    action('search query '+q,query)
  if a.route=='/art-gallery.html':
   for selector in ['#artGalleryCategory','#artGalleryBook','#artGalleryTheme']:
    def filter_(selector=selector):
     e=pg.locator(selector);opts=e.locator('option').evaluate_all('es=>es.filter(e=>!e.disabled && e.value).map(e=>e.value)');assert opts
     e.select_option(opts[0]);pg.wait_for_timeout(300);assert e.input_value()==opts[0];return {'selection':opts[0],'visible_cards':pg.locator('[data-gallery-card]:visible').count()}
    action('gallery filter '+selector,filter_)
   def reset():
    pg.locator('#artGalleryReset').click();pg.wait_for_timeout(300);assert pg.locator('#artGallerySearch').input_value()=='';return {'visible_cards':pg.locator('[data-gallery-card]:visible').count()}
   action('gallery filter reset',reset)
   def search():
    x=pg.locator('#artGallerySearch');x.fill('Emma');pg.wait_for_timeout(400);return {'query':x.input_value(),'cards':pg.locator('[data-gallery-card]:visible').count()}
   action('gallery Emma filter',search)
   # Verify all current visible cards by actually activating their link.
   for i in range(min(12,pg.locator('.fc-gallery-picture:visible').count())):
    def open_card(i=i):
     x=pg.locator('.fc-gallery-picture:visible').nth(i);x.focus();x.press('Enter');pg.wait_for_timeout(350);d=pg.locator('#artGalleryDialog[open]');assert d.count()
     p=d.locator('#artGalleryStandaloneImage');fr=d.locator('#artGalleryFrame');return {'standalone':p.count() and p.first.is_visible(),'iframe':fr.count() and fr.first.is_visible()}
    action('gallery actual card open '+str(i),open_card);pg.keyboard.press('Escape');pg.wait_for_timeout(160)
  br.close()
 (out/'specific-results.json').write_text(json.dumps({'candidate':c,'route':a.route,'width':a.width,'results':rows},indent=2));print(json.dumps({'route':a.route,'width':a.width,'counts':{s:sum(r['status']==s for r in rows) for s in ['PASS','FAIL','PENDING','UNAVAILABLE']}}))
if __name__=='__main__':main()
