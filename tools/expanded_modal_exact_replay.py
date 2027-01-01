#!/usr/bin/env python3
"""Actual changed disclosure regions and complete Kirtland modal action replay."""
import argparse,json,threading,http.server,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def main():
 p=argparse.ArgumentParser();p.add_argument('--route',required=True);p.add_argument('--width',type=int,required=True);p.add_argument('--out',type=Path,default=Path('expanded-evidence'));p.add_argument('--candidate',required=True);a=p.parse_args();h={390:844,1366:848,1920:1000}[a.width];a.out.mkdir(exist_ok=True,parents=True)
 r=subprocess.check_output(['git','rev-list','--parents','-n1','HEAD'],text=True).split();assert a.candidate in r;server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}';rows=[]
 with sync_playwright() as pw:
  br=pw.chromium.launch(headless=True,args=['--no-sandbox']);pg=br.new_page(viewport={'width':a.width,'height':h});pg.goto(base+a.route,wait_until='domcontentloaded');pg.wait_for_timeout(400)
  for i in range(pg.locator('main details > summary:visible').count()):
   sm=pg.locator('main details > summary:visible').nth(i);row={'label':sm.inner_text(),'index':i,'status':'PENDING'}
   try:
    sm.scroll_into_view_if_needed();parent=sm.locator('xpath=..');before=parent.evaluate('e=>e.open')
    if not before:sm.focus();sm.press('Enter');pg.wait_for_timeout(180)
    assert parent.evaluate('e=>e.open');b=parent.evaluate("e=>{let r=e.getBoundingClientRect();return {top:r.top+scrollY,bottom:r.bottom+scrollY}}")
    y=max(0,b['top']-100);screens=[]
    while True:
     pg.evaluate('y=>window.scrollTo(0,y)',y);pg.wait_for_timeout(180);cy=pg.evaluate('scrollY');f=a.out/f'disclosure-{i}-{len(screens)}.jpg';pg.screenshot(path=str(f),type='jpeg',quality=85);screens.append({'y':cy,'path':str(f)})
     if cy+h>=b['bottom']+30 or cy+h>=pg.evaluate('document.documentElement.scrollHeight')-2:break
     if len(screens)>50:raise AssertionError('expanded region exceptionally long')
     y=cy+h-160
    row.update(status='PASS',region=b,frames=screens,actual_open=True)
    if not before:sm.scroll_into_view_if_needed();sm.focus();sm.press('Enter');pg.wait_for_timeout(150);assert not parent.evaluate('e=>e.open')
   except Exception as e:row.update(status='FAIL',error=repr(e))
   rows.append(row)
  if 'settle-this' in a.route:
   tr=pg.locator('#settle-12-build-in-faith figure>a').first
   def open_():
    tr.scroll_into_view_if_needed();tr.focus();tr.press('Enter');d=pg.locator('#topicArtworkDetailDialog[open]');d.wait_for(state='visible');pg.wait_for_timeout(250);return d
   def check(label,fn):
    row={'label':label}
    try:row.update(fn() or {});row['status']='PASS'
    except Exception as e:row.update(status='FAIL',error=repr(e));pg.keyboard.press('Escape')
    rows.append(row)
   def x_close():
    d=open_();x=d.locator('[data-topic-art-close]').first;x.click();pg.wait_for_timeout(150);assert not d.count();assert tr.evaluate('e=>document.activeElement===e');return {'focus_return':True}
   check('actual X close and focus return',x_close)
   def foot_close():
    d=open_();x=d.locator('.fc-artwork-viewer-close-pill').first;x.scroll_into_view_if_needed();x.click();pg.wait_for_timeout(150);assert not d.count();assert tr.evaluate('e=>document.activeElement===e');return {'focus_return':True}
   check('actual footer Close and focus return',foot_close)
   def continue_():
    d=open_();x=d.locator('[data-topic-art-continue]').first;assert x.count();x.scroll_into_view_if_needed();x.click();pg.wait_for_timeout(900);assert not d.count();return {'actual_destination':pg.url,'active':pg.evaluate('document.activeElement?.id')}
   check('actual Continue from art into study',continue_)
   def scripture():
    d=open_();x=d.locator('a.fc-inline-scripture').first;assert x.count();x.scroll_into_view_if_needed();x.click();pg.wait_for_timeout(350);assert pg.locator('#fc-scripture-reader[open]').count();pg.keyboard.press('Escape');pg.wait_for_timeout(160);assert not pg.locator('#fc-scripture-reader[open]').count();pg.keyboard.press('Escape');pg.wait_for_timeout(150);return {'scripture_opened':True}
   check('actual scripture popup within Kirtland artwork',scripture)
   def source():
    d=open_();x=d.locator('a[href*="kirtland-temple"]').first;x.scroll_into_view_if_needed();href=x.get_attribute('href');assert 'churchofjesuschrist.org/study/history/topics/kirtland-temple' in href
    # Verify actual browser destination request without downloading third-party contents.
    seen=[];ctx=pg.context
    def route(rt):
     seen.append(rt.request.url);rt.fulfill(status=200,content_type='text/plain',body='Controlled verification: official source destination')
    ctx.route('**/study/history/topics/kirtland-temple?**',route)
    with ctx.expect_page(timeout=5000) as pp:x.click()
    new=pp.value;new.wait_for_load_state('domcontentloaded');assert any('kirtland-temple' in z for z in seen);new.close();ctx.unroute('**/study/history/topics/kirtland-temple?**');pg.keyboard.press('Escape');return {'source_navigation':seen,'controlled_destination_only':True}
   check('actual Kirtland source action destination',source)
  br.close()
 (a.out/'expanded-results.json').write_text(json.dumps({'candidate':a.candidate,'route':a.route,'width':a.width,'results':rows},indent=2));print(json.dumps({'route':a.route,'width':a.width,'pass':sum(x['status']=='PASS' for x in rows),'fail':sum(x['status']=='FAIL' for x in rows)}))
if __name__=='__main__':main()
