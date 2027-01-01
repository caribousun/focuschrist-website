import json,os,sys,http.server,threading,time
from pathlib import Path
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
local=f"http://127.0.0.1:{server.server_port}"
paths=["/jesus-christ/parables/birds-lilies.html","/jesus-christ/parables/budding-fig.html","/jesus-christ/parables/bridegroom.html","/jesus-christ/parables/barren-fig.html","/jesus-christ/parables/blind-guides.html","/jesus-christ/parables/grain-wheat.html","/jesus-christ/parables/doorkeeper.html","/jesus-christ/parables/friend-midnight.html","/jesus-christ/parables/growing-seed.html","/jesus-christ/parables/hearing.html","/jesus-christ/parables/good-shepherd.html","/jesus-christ/parables/great-supper.html","/jesus-christ/parables/faithful-servant.html","/jesus-christ/parables/divided-house.html","/jesus-christ/parables/closed-door.html","/jesus-christ/parables/good-samaritan.html","/jesus-christ/parables/children-marketplace.html","/jesus-christ/parables/hen-chicks.html","/jesus-christ/parables/lamp.html","/jesus-christ/parables/lost-coin.html","/jesus-christ/parables/laborers-vineyard.html","/jesus-christ/parables/king-war.html","/jesus-christ/parables/lost-sheep.html","/jesus-christ/parables/hidden-treasure.html","/jesus-christ/parables/minas.html","/jesus-christ/parables/mercy.html","/jesus-christ/parables/kingdom.html","/jesus-christ/parables/householder.html","/jesus-christ/parables/leaven.html","/jesus-christ/parables/prodigal-son.html","/jesus-christ/parables/returning-spirit.html","/jesus-christ/parables/neighbor.html","/jesus-christ/parables/parent-gifts.html","/jesus-christ/parables/mustard-seed.html","/jesus-christ/parables/new-wineskins.html","/jesus-christ/parables/pearl.html","/jesus-christ/parables/persistent-widow.html","/jesus-christ/parables/net.html","/jesus-christ/parables/new-patch.html","/jesus-christ/parables/mote-beam.html","/jesus-christ/parables/pharisee-publican.html","/jesus-christ/parables/strong-man.html","/jesus-christ/parables/sower.html","/jesus-christ/parables/rich-man-lazarus.html","/jesus-christ/parables/salt.html","/jesus-christ/parables/sheep-sabbath.html","/jesus-christ/parables/rich-fool.html","/jesus-christ/parables/settle-adversary.html","/jesus-christ/parables/servant-duty.html","/jesus-christ/parables/talents.html","/jesus-christ/parables/royal-wedding.html","/jesus-christ/parables/sheep-goats.html","/jesus-christ/parables/stewardship.html","/jesus-christ/parables/watchfulness.html","/jesus-christ/parables/unmerciful-servant.html","/jesus-christ/parables/thief-night.html","/jesus-christ/parables/ten-virgins.html","/jesus-christ/parables/vine-branches.html","/jesus-christ/parables/tree-fruit.html","/jesus-christ/parables/unjust-steward.html","/jesus-christ/parables/wedding-places.html","/jesus-christ/parables/watchful-servants.html","/jesus-christ/parables/two-debtors.html","/jesus-christ/parables/tower-builder.html","/jesus-christ/parables/two-sons.html","/jesus-christ/parables/woman-childbirth.html","/jesus-christ/parables/wise-foolish-builders.html","/jesus-christ/parables/wicked-tenants.html","/jesus-christ/parables/wheat-tares.html"]
lane=int(sys.argv[1]);rows=[];Path('parable-receipt').mkdir(exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,args=['--no-sandbox'])
 for path in paths[lane-1::6]:
  for w,h in [(1366,848),(390,844)]:
   page=browser.new_page(viewport={'width':w,'height':h});row={'path':path,'width':w}
   try:
    page.goto(local+path,wait_until='domcontentloaded',timeout=20000)
    loc=page.locator('#continue-study .jj-directory:has(> .jj-card:nth-child(3):last-child)')
    count=loc.count();row['match_count']=count
    if count==1:
     row.update(loc.evaluate("""e=>{let cards=[...e.children];return {widths:cards.map(n=>n.getBoundingClientRect().width),columns:getComputedStyle(e).gridTemplateColumns,gridLast:getComputedStyle(cards.at(-1)).gridColumn,links:cards.map(a=>a.getAttribute('href')),overflow:document.documentElement.scrollWidth>innerWidth,ys:cards.map(n=>n.getBoundingClientRect().y)}}"""))
     row['pass']=not row['overflow'] and len(row['widths'])==3 and max(row['widths'])-min(row['widths'])<2 and (w<1000 or max(row['ys'])-min(row['ys'])<2)
     if path in ['/jesus-christ/parables/sower.html','/jesus-christ/parables/ten-virgins.html','/jesus-christ/parables/talents.html','/jesus-christ/parables/prodigal-son.html','/jesus-christ/parables/good-samaritan.html','/jesus-christ/parables/wise-foolish-builders.html']:
      loc.scroll_into_view_if_needed();page.wait_for_timeout(800);page.screenshot(path='parable-receipt/'+path.split('/')[-1]+f'-{w}.png')
    else:
     row['pass']=count==0;row['no_matching_three_card_grid']=True
   except Exception as e:row['pass']=False;row['error']=repr(e)
   print(json.dumps(row),flush=True);rows.append(row);page.close()
 browser.close()
json.dump(rows,open('parable-receipt/results.json','w'),indent=2)
if not all(r['pass'] for r in rows):sys.exit(1)
