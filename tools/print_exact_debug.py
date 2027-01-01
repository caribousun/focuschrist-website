import json,threading,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=s.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{s.server_port}'
out=Path('print-debug');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for method in ['pointer','keyboard']:
  pg=b.new_page(viewport={'width':390,'height':844});pg.add_init_script("""(()=>{window._e={calls:[],events:[],registrations:[]};let old=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(type,fn,opt){if(type==='click'&&this instanceof HTMLElement&&this.matches('[data-print-study]'))window._e.registrations.push(new Error().stack);return old.call(this,type,fn,opt)};window.print=()=>{let c=document.querySelector('.fc-print-copy');window._e.calls.push({stack:new Error().stack,copy:c?.textContent.slice(0,150),active:document.activeElement?.outerHTML.slice(0,150),htmlClass:document.body.className})};document.addEventListener('click',e=>{let t=e.target.closest?.('[data-print-study]');if(t)window._e.events.push({trusted:e.isTrusted,detail:e.detail,ts:e.timeStamp,html:t.outerHTML.slice(0,150)})},true)})();""")
  pg.goto(base+'/history/emma-hale-smith.html',wait_until='domcontentloaded');pg.wait_for_timeout(500)
  # Reproduce actual combined G5 sequence before print.
  nav=pg.locator('.hamburger').first;nav.focus();nav.press('Enter');pg.wait_for_timeout(150);pg.keyboard.press('Escape');pg.wait_for_timeout(150)
  se=pg.locator('[data-site-search-trigger]').first;se.focus();se.press('Enter');pg.wait_for_timeout(200);pg.keyboard.press('Escape');pg.wait_for_timeout(120)
  save=pg.locator('[data-save-study]').first;save.scroll_into_view_if_needed();pg.evaluate("localStorage.removeItem('focusChrist.savedStudies.v1')");save.click();pg.wait_for_timeout(100);save.click();pg.wait_for_timeout(100)
  pg.evaluate("window._e.calls=[];window._e.events=[]")
  summary=pg.locator('#print-emma>summary');summary.click();button=pg.locator('[data-print-study=emma]');button.scroll_into_view_if_needed()
  if method=='pointer':button.click()
  else:button.focus();button.press('Enter')
  pg.wait_for_timeout(350);d=pg.evaluate('window._e');(out/(method+'.json')).write_text(json.dumps(d,indent=2));print(method,json.dumps(d),flush=True);pg.close()
 b.close()
