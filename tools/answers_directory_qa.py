import json,http.server,threading,time
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),H);threading.Thread(target=server.serve_forever,daemon=True).start();local=f"http://127.0.0.1:{server.server_port}"
out=Path('directory-receipt');out.mkdir(exist_ok=True);rows=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for w,h in [(1366,848),(390,844)]:
  page=browser.new_page(viewport={'width':w,'height':h});row={'width':w}
  try:
   page.goto(local+'/answers.html',wait_until='domcontentloaded',timeout=25000);page.evaluate('document.fonts.ready')
   trigger=page.locator('button.fc-topic-browse-trigger');trigger.wait_for(state='visible',timeout=15000);trigger.scroll_into_view_if_needed();trigger.click()
   dialog=page.locator('#study-topics-dialog[open]');dialog.wait_for()
   row['description']=dialog.locator('#fc-topic-dialog-description').inner_text()
   row['groups']=dialog.locator('.fc-c-topic-group').count()
   row['topics']=dialog.locator('.fc-c-topic-group li a').count()
   row['headings']=dialog.locator('.fc-c-topic-group h3').evaluate_all('(es)=>es.map(e=>({label:e.innerText,align:getComputedStyle(e).textAlign,justify:getComputedStyle(e).justifyContent}))')
   a=dialog.get_by_role('link',name='Emma Hale Smith',exact=True);row['href']=a.get_attribute('href');row['group']=a.evaluate("e=>e.closest('section').querySelector('h3').innerText")
   a.scroll_into_view_if_needed();page.wait_for_timeout(300);page.screenshot(path=str(out/f'directory-{w}.png'))
   row['pass']=row['description']=='34 studies in four categories' and row['groups']==4 and row['topics']==34 and all(x['align']=='center' and x['justify']=='center' for x in row['headings']) and row['href']=='history/emma-hale-smith.html' and 'RESTORATION' in row['group'].upper()
   page.keyboard.press('Escape');row['closed']=page.locator('#study-topics-dialog[open]').count()==0;row['focus']=trigger.evaluate('e=>document.activeElement===e')
   trigger.click();a.click();page.wait_for_url('**/history/emma-hale-smith.html');row['nav']=page.url.endswith('/history/emma-hale-smith.html');row['pass']=row['pass'] and row['closed'] and row['focus'] and row['nav']
  except Exception as e:row['pass']=False;row['error']=repr(e)
  rows.append(row);print(json.dumps(row),flush=True);page.close()
 browser.close()
json.dump(rows,open(out/'results.json','w'),indent=2)
if not all(r['pass'] for r in rows):raise SystemExit(1)
