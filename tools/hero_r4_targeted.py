from playwright.sync_api import sync_playwright
import argparse,json,threading,http.server,subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--lane',type=int,required=True);a=p.parse_args()
routes=["/jesus-christ/parables/minas.html","/jesus-christ/parables/children-marketplace.html","/jesus-christ/parables/net.html","/jesus-christ/parables/mercy.html","/jesus-christ/parables/hearing.html","/jesus-christ/parables/faithful-servant.html","/jesus-christ/parables/sheep-goats.html","/jesus-christ/parables/kingdom.html","/jesus-christ/parables/ten-virgins.html","/history/john-tanner.html","/jesus-christ/doctrine-of-christ.html","/art-gallery.html","/search.html"];route=routes[a.lane-1];out=Path('hero-r4-target');out.mkdir(exist_ok=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=server.serve_forever,daemon=True).start();rows=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True)
 for w,h in [(390,844),(1366,848),(1920,1000)]:
  pg=b.new_page(viewport={'width':w,'height':h});pg.goto(f'http://127.0.0.1:{server.server_port}'+route);pg.evaluate('document.fonts.ready');pg.wait_for_timeout(500)
  hero=pg.locator('a[data-hero-viewer]').first
  if hero.count() and hero.is_visible():
   g=hero.evaluate("""a=>({href:a.href,box:a.getBoundingClientRect().toJSON(),desktop:a.style.getPropertyValue('--topic-hero-desktop'),mobile:a.style.getPropertyValue('--topic-hero-mobile'),picture:a.querySelector('img')?.currentSrc||null,before:getComputedStyle(a,'::before').backgroundImage,fit:getComputedStyle(a,'::before').backgroundSize})""")
   pg.screenshot(path=str(out/f'{w}-hero.jpg'));hero.focus();hero.press('Enter');d=pg.locator('dialog[open]').last;d.wait_for(state='visible',timeout=6000)
   for i in range(40):
    if d.locator('img').count() and d.locator('img').first.evaluate('i=>i.complete&&i.naturalWidth>0&&!i.hidden&&i.getBoundingClientRect().height>5'):break
    pg.wait_for_timeout(150)
   assert d.locator('img').count() and d.locator('img').first.evaluate('i=>i.naturalWidth>0&&!i.hidden&&i.getBoundingClientRect().height>5')
   g['viewer']=d.locator('img').first.evaluate('i=>({src:i.currentSrc,natural:[i.naturalWidth,i.naturalHeight],rect:i.getBoundingClientRect().toJSON()})')
   pg.screenshot(path=str(out/f'{w}-viewer.jpg'));pg.keyboard.press('Escape');pg.wait_for_timeout(200);g['focus_return']=hero.evaluate('e=>e===document.activeElement');assert g['focus_return']
  else:g={}
  if route.endswith('kingdom.html'):
   a0=pg.locator('main .jj-directory > .jj-card[href$="/grain-wheat.html"]').first;a0.scroll_into_view_if_needed();g['grain']=a0.evaluate("a=>({box:a.getBoundingClientRect().toJSON(),parent:a.parentElement.getBoundingClientRect().toJSON(),siblings:[...a.parentElement.children].map(x=>x.getBoundingClientRect().width)})");pg.screenshot(path=str(out/f'{w}-grain.jpg'))
   if w>700:assert g['grain']['box']['width']<g['grain']['parent']['width']*.65
  if route.endswith('doctrine-of-christ.html') and w==390:
   g['doctrine_image']=pg.locator('.dc-hero-link img').evaluate("i=>({rect:i.getBoundingClientRect().toJSON(),natural:[i.naturalWidth,i.naturalHeight]})");assert 255<=g['doctrine_image']['rect']['height']<=265,g
  assert not pg.evaluate('document.documentElement.scrollWidth>innerWidth')
  rows.append({'route':route,'width':w,'status':'PASS',**g});pg.close()
(out/'results.json').write_text(json.dumps({'candidate':'00cb7f31fc6f253b69a7677d35b6bd39dc5b2276','rows':rows},indent=2))
