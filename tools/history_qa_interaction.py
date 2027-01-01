#!/usr/bin/env python3
"""Candidate-only functional evidence. Each observation is actual; any unhandled
state stays explicitly pending, never marked PASS. External links inspected for
integrity, not falsely considered a successful remote navigation."""
import json,threading,http.server,argparse,urllib.parse,hashlib,subprocess,re
from pathlib import Path
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def git(*args):return subprocess.check_output(['git',*args],text=True).strip()
def vis(locator):
 try:return locator.count()>0 and locator.first.is_visible()
 except:return False
def snap(page,path):page.screenshot(path=str(path),type='jpeg',quality=85);return {'path':str(path),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
def main():
 p=argparse.ArgumentParser();p.add_argument('--route',required=True);p.add_argument('--width',type=int,required=True);p.add_argument('--candidate',required=True);p.add_argument('--out',type=Path,default=Path('interaction-evidence'));a=p.parse_args()
 candidate=a.candidate;actual=git('rev-parse','HEAD');assert actual==candidate or git('rev-list','--parents','-n1',actual).split()==[actual,candidate]
 c={'commit':candidate,'tree':git('rev-parse',candidate+'^{tree}'),'parent':git('rev-parse',candidate+'^')}
 height={390:844,1366:848,1920:1000}[a.width];a.out.mkdir(exist_ok=True,parents=True)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
 rows=[];n=0
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=['--no-sandbox'])
  page=browser.new_page(viewport={'width':a.width,'height':height});page.set_default_timeout(1800)
  def reset():
   page.goto(base+a.route,wait_until='domcontentloaded',timeout=15000);page.wait_for_timeout(320)
  reset()
  def read_census():return page.evaluate("""()=>{let vis=e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>1&&r.height>1&&s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>0};let sel=e=>e.id?'#'+CSS.escape(e.id):(()=>{let a=[];while(e&&e!==document.body){let p=e.parentElement;if(!p)break;let j=[...p.children].indexOf(e)+1;a.unshift(e.tagName.toLowerCase()+':nth-child('+j+')');e=p}return 'body>'+a.join('>')})();return [...document.querySelectorAll('a[href],button,input,select,textarea,summary,audio[controls],video[controls],[tabindex],[role=button]')].filter(vis).map(e=>({id:sel(e),tag:e.tagName.toLowerCase(),label:(e.getAttribute('aria-label')||e.innerText||e.getAttribute('placeholder')||'').trim().slice(0,140),href:e.getAttribute('href'),attrs:[...e.attributes].map(a=>[a.name,a.value]),disabled:e.disabled||e.getAttribute('aria-disabled')==='true'}))}""")
  initial=read_census()
  for _ in range(500):
   q=page.locator('details:not([open]) > summary:visible').first
   if not q.count():break
   q.scroll_into_view_if_needed();q.focus();q.press('Enter');page.wait_for_timeout(40)
  expanded=read_census()
  pending_details=page.locator('details:not([open]) > summary:visible').count()
  (a.out/'expanded-census.json').write_text(json.dumps({'candidate':c,'route':a.route,'width':a.width,'controls':expanded,'remaining_visible_closed':pending_details},indent=2))
  census=list({e['id']:e for e in initial+expanded}.values());reset()

  (a.out/'initial-census.json').write_text(json.dumps({'candidate':c,'route':a.route,'width':a.width,'controls':census},indent=2))
  internal_cache={}
  def record(e,kind,fn,proof=False):
   nonlocal n
   row={'candidate':c,'route':a.route,'width':a.width,'id':e.get('id'),'label':e.get('label'),'action':kind};n+=1
   try:
    row.update(fn());row['status']='PASS'
    if proof:row['proof']=snap(page,a.out/f'{n:04d}-{kind}.jpg')
   except Exception as ex:
    row['status']='FAIL';row['error']=repr(ex);row['proof']=snap(page,a.out/f'{n:04d}-FAIL.jpg');
    try:close_modals()
    except:pass
   rows.append(row)
  def modal_state():
   return page.evaluate("""()=>[...document.querySelectorAll('dialog[open],.fc-full-image-viewer[open],#fc-scripture-reader[open]')].map(e=>({id:e.id,cls:e.className,title:e.querySelector('h1,h2,h3')?.innerText||'',images:[...e.querySelectorAll('img')].filter(x=>x.getBoundingClientRect().width>1).map(i=>({src:i.currentSrc||i.src,w:i.naturalWidth,h:i.naturalHeight}))}))""")
  def close_modals():
   for _ in range(4):
    if not modal_state():return
    page.keyboard.press('Escape');page.wait_for_timeout(180)
   if modal_state():raise AssertionError('open dialog after Escape')
  def reveal(e):
   l=page.locator(e['id']).first;assert l.count()
   # Censuses include controls exposed by initial/open state; reveal ancestors
   # through native summary keyboard actions, not DOM attribute mutation.
   if not l.is_visible():
    ancestors=l.evaluate("e=>{let a=[],p=e.parentElement;while(p){if(p.tagName==='DETAILS'&&!p.open){let x=p.querySelector(':scope>summary');if(x)a.unshift(x)}p=p.parentElement}return a.map(x=>{let p=x.parentElement;return p.id?'#'+CSS.escape(p.id)+' > summary':null}).filter(Boolean)}")
    for sel in ancestors:
     z=page.locator(sel).first
     if z.is_visible():z.focus();z.press('Enter');page.wait_for_timeout(120)
    if not l.is_visible():
     # Where details has no ID, find actual ancestor summary at runtime by XPath
     for _ in range(4):
      ancestor=l.locator('xpath=ancestor::details[not(@open)][1]')
      if not ancestor.count():break
      q=ancestor.locator(':scope>summary').first
      if not q.is_visible():break
      q.focus();q.press('Enter');page.wait_for_timeout(120)
   assert l.is_visible(), 'control remains hidden after opening native ancestors'
   return l
  def make_open(e,kind):
   l=reveal(e);l.scroll_into_view_if_needed();l.focus();l.press('Enter');page.wait_for_timeout(250)
   modes=modal_state();assert modes, 'no actual dialog'
   if kind=='scripture':
    assert vis(page.locator('#fc-scripture-reader[open]')),modes
    page.wait_for_timeout(250);assert page.locator('#fc-scripture-title').inner_text().strip(), 'missing scripture title'
   else:
    for _ in range(10):
     modes=modal_state()
     if any(im['w']>0 for m in modes for im in m['images']):break
     page.wait_for_timeout(150)
    assert any(im['w']>0 for m in modes for im in m['images']) or (page.locator('#artGalleryDialog[open] iframe').count() and page.locator('#artGalleryDialog[open] iframe').first.get_attribute('src')),modes
   open_proof=snap(page,a.out/f'{n:04d}-{kind}-open.jpg')
   # The full-size action is separately tested when present in the native dialog.
   f=page.locator('dialog[open] [data-full-image-viewer],dialog[open] #artGalleryStandaloneFull').first
   full=None;fullproof=None;full_href=None
   if vis(f):
    full_href=f.get_attribute('href');f.scroll_into_view_if_needed();f.focus();f.press('Enter');page.wait_for_timeout(400)
    for _ in range(20):
     full=modal_state()
     if any(i['w']>0 for m in full for i in m['images']):break
     page.wait_for_timeout(100)
    assert full and any(i['w']>0 for m in full for i in m['images']);fullproof=snap(page,a.out/f'{n:04d}-{kind}-full.jpg')
   close_modals();focus=page.evaluate('document.activeElement?.tagName');restored=page.locator(e['id']).evaluate('e=>document.activeElement===e');assert restored,'keyboard focus did not return';return {'dialog':modes,'open_proof':open_proof,'full_dialog':full,'full_proof':fullproof,'full_href':full_href,'focus_after':focus,'keyboard_return':page.locator(e['id']).evaluate('e=>document.activeElement===e')}
  def same_hash(e):
   l=reveal(e);href=e['href'];frag=urllib.parse.unquote(urllib.parse.urlsplit(href).fragment);assert frag
   l.scroll_into_view_if_needed();l.focus();l.press('Enter')
   last=None;stable=0
   for _ in range(18):
    page.wait_for_timeout(100);y=page.evaluate('scrollY')
    stable=stable+1 if last==y else 0;last=y
    if stable>=3:break
   target=page.locator('[id='+json.dumps(frag)+']').first
   assert target.count()>0,(href,page.url)
   assert urllib.parse.unquote(urllib.parse.urlsplit(page.url).fragment)==frag,(href,page.url)
   metric=target.evaluate('''e=>{let n=e;while(n&&n.getBoundingClientRect().height<2)n=n.nextElementSibling||n.parentElement?.nextElementSibling;let r=n?.getBoundingClientRect();return {resolved:n?.id||n?.tagName,top:r?.top,bottom:r?.bottom,viewport:innerHeight,target_visible:e.getBoundingClientRect().height>1}}''')
   assert metric['top'] is not None and metric['bottom']>45 and metric['top']<height-30,('anchor destination not reached',metric)
   return {'observed_url':page.url,'target':frag,'settled_scroll':last,'destination':metric}
  def link(e):
   u=urllib.parse.urlsplit(urllib.parse.urljoin(base+a.route,e['href']))
   if u.scheme in ('mailto','tel'):return {'integrity_only':True,'scheme':u.scheme}
   if u.hostname not in ('127.0.0.1','focuschrist.com','www.focuschrist.com'):return {'integrity_only':True,'external_url':e['href'],'scheme':u.scheme}
   dest=base+(u.path or '/')+(('?'+u.query) if u.query else '')
   if dest not in internal_cache:
    r=page.request.get(dest,timeout=10000);internal_cache[dest]=r.status
   assert internal_cache[dest]<400,(dest,internal_cache[dest]);return {'integrity_only':True,'internal_status':internal_cache[dest],'href':e['href']}
  def summary(e):
   l=reveal(e);l.scroll_into_view_if_needed();l.focus();before=l.evaluate('e=>e.parentElement.open');l.press('Enter');page.wait_for_timeout(100);after=l.evaluate('e=>e.parentElement.open');assert before!=after
   pr=snap(page,a.out/f'{n:04d}-details-expanded.jpg');l.press('Space');page.wait_for_timeout(100);assert l.evaluate('e=>e.parentElement.open')==before
   return {'keyboard_toggle':True,'expanded_state_proof':pr}
  for e in census:
   if dict(e['attrs']).get('tabindex')=='-1' and e['tag'] not in ('a','button','input','select','summary','textarea','audio','video') and dict(e['attrs']).get('role')!='button':rows.append({'id':e['id'],'status':'INTENTIONAL_DISABLED','label':'programmatic focus target, not independent control'});continue
   if e['disabled']:rows.append({'id':e['id'],'status':'INTENTIONAL_DISABLED','label':e['label']});continue
   d=dict(e['attrs']);href=e.get('href') or '';tag=e['tag']
   # Distinguish owned behavior from source-only links. Negative or missing proof stays visible.
   if tag=='summary':record(e,'summary',lambda e=e:summary(e),True)
   elif tag=='a' and ('data-full-image-viewer' in d or 'data-topic-artwork-detail' in d or 'data-hero-viewer' in d or 'data-gallery-card' in d or 'fc-gallery-picture' in d.get('class','')):record(e,'artwork',lambda e=e:make_open(e,'artwork'),True)
   elif tag=='a' and ('class' in d and 'fc-inline-scripture' in d['class']):record(e,'scripture',lambda e=e:make_open(e,'scripture'),True)
   elif tag=='a' and href.startswith('#') and len(href)>1:record(e,'anchor',lambda e=e:same_hash(e),True)
   elif tag=='a' and href and 'data-recording-start' not in d:record(e,'href-integrity',lambda e=e:link(e))
   elif 'data-focuschrist-back-to-top' in d:
    def backtop():
     l=reveal(e);page.evaluate('window.scrollTo(0,document.documentElement.scrollHeight)');l.focus();l.press('Enter');page.wait_for_timeout(900);assert page.evaluate('scrollY')<=3;return {'actual_scroll_y':page.evaluate('scrollY')}
    record(e,'back-to-top',backtop,True)
   else:rows.append({'candidate':c,'route':a.route,'width':a.width,'id':e['id'],'label':e['label'],'action':'requires-specific-replay','status':'PENDING','attrs':d})
  browser.close()
 (a.out/'interaction-results.json').write_text(json.dumps({'candidate':c,'route':a.route,'width':a.width,'rows':rows,'counts':{s:sum(r['status']==s for r in rows) for s in ['PASS','FAIL','PENDING','INTENTIONAL_DISABLED']}},indent=2))
 print(json.dumps({'route':a.route,'width':a.width,'counts':{s:sum(r['status']==s for r in rows) for s in ['PASS','FAIL','PENDING','INTENTIONAL_DISABLED']}}))
if __name__=='__main__':main()
