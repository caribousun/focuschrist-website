#!/usr/bin/env python3
"""Independent CURRENT sitemap/index validation; historical Adams fixture test remains separate & reported."""
import sys,json,hashlib,subprocess
from pathlib import Path
from urllib.parse import urlsplit,unquote,parse_qs,urljoin
from xml.etree import ElementTree as ET
sys.path.insert(0,str(Path.cwd()/'tools'))
from build_site_search import build,visible,clean
from answer_study_qa import Document
ROOT=Path.cwd()
actual=json.loads((ROOT/'site-search-index.json').read_text())
expected=build()
assert actual==expected,'generated index differs from exact current sources'
routes={('/index.html' if urlsplit(x.text).path in ('','/') else urlsplit(x.text).path) for x in ET.parse(ROOT/'sitemap.xml').getroot().findall('{*}url/{*}loc')}
assert len(routes|{'/search.html'})==149 and set(actual['pages'])==routes-{'/search.html'}
gallery=json.loads((ROOT/'art-gallery.json').read_text());art={x['id']:x for x in gallery['artworks']}
assert len(art)==len(gallery['artworks'])
cache={};urls=set();counts={'base':0,'fragment':0,'artwork':0,'thumbnails':0}
def doc(p):
 if p not in cache:
  d=Document();d.feed((ROOT/p.lstrip('/')).read_text());cache[p]=d
 return cache[p]
for r in actual['records']:
 u=urlsplit(r['url']);assert r['url'] not in urls and not u.scheme and not u.netloc and u.path.startswith('/') and '..' not in u.path,r['url'];urls.add(r['url'])
 assert (ROOT/u.path.lstrip('/')).is_file(),r['url']
 if u.fragment:
  assert unquote(u.fragment) in {n.attrs.get('id') for n in doc(u.path).root.walk()},r['url'];counts['fragment']+=1
 elif u.query:
  key=parse_qs(u.query)['picture'][0];assert u.path=='/art-gallery.html' and key in art,r['url'];a=art[key]; assert r['title']==a['title'] and r.get('thumbnail')==a['thumbnail'],r['url'];counts['artwork']+=1
 else:counts['base']+=1
 if r.get('thumbnail'):assert (ROOT/r['thumbnail'].lstrip('/')).is_file(),r['url'];counts['thumbnails']+=1
assert counts['artwork']==len(art)
fallbacks=[]
for p in routes|{'/search.html','/404.html'}:
 nodes=list(doc(p).root.walk());triggers=[n for n in nodes if 'data-site-search-trigger' in n.attrs]
 assert len(triggers)==1 and triggers[0].attrs.get('aria-label')=='Search focusChrist',p
 scripts=[n.attrs.get('src','') for n in nodes if n.tag=='script']
 if not any('site-search.js' in x and x.split('?')[0].endswith('site-search.js') for x in scripts):
  assert urlsplit(urljoin('https://focuschrist.com'+p,triggers[0].attrs.get('href',''))).path=='/search.html',p
  current=subprocess.check_output(['git','rev-parse','HEAD:'+p.lstrip('/')]).decode().strip(); prior=subprocess.check_output(['git','rev-parse','d75cae4f75a014c701c3808c20ac31319797802f:'+p.lstrip('/')]).decode().strip();assert current==prior,p
  fallbacks.append({'route':p,'direct_search_href':triggers[0].attrs.get('href'),'unchanged_git_blob':current})
 assert any(n.tag=='link' and 'site-search.css' in n.attrs.get('href','') for n in nodes),p
 for src in scripts:
  if src and ('site-search.js' in src or 'answer-bank-' in src):
   u=urlsplit(src); assert (not u.scheme and not u.netloc) or (u.scheme=='https' and u.netloc=='focuschrist.com'),(p,src)
   root=(ROOT/u.path.lstrip('/')) if u.path.startswith('/') else (ROOT/p.lstrip('/')).parent/u.path
   assert root.is_file(),(p,src)
 nodes0=[n for n in doc('/search.html').root.walk() if n.tag=='script'];required=['site-common.js','answer-bank-data.js','answer-bank-matcher.js','answer-bank-guards.js','site-search.js'];scripts0=[n.attrs.get('src','').split('?')[0] for n in nodes0]
 assert [x for x in scripts0 if x in required]==required
 assert any('data-answer-bank-search' in n.attrs for n in nodes0)
for a in gallery['artworks']:
 assert (ROOT/a['fullImage'].lstrip('/')).is_file(),a['id']
 for o in a['occurrences']:
  if o.get('sourceHref'):
   u=urlsplit(o['sourceHref']);assert (not u.scheme and not u.netloc) or (u.scheme=='https' and u.netloc=='focuschrist.com'),o['id']
   p='/index.html' if u.path in ('','/') else u.path
   if u.path:
    assert (ROOT/p.lstrip('/')).is_file(),o['id']
    if u.fragment:assert unquote(u.fragment) in {n.attrs.get('id') for n in doc(p).root.walk()},o['id']
fixture=Document();fixture.feed('<main><p>Visible teaching</p><nav>SECRET NAV</nav><dialog>SECRET DIALOG</dialog><div hidden>SECRET HIDDEN</div><script>SECRET SCRIPT</script><footer>SECRET FOOTER</footer><div aria-hidden="true">SECRET ARIA</div><div style="display:none">SECRET STYLE</div></main>')
assert 'SECRET' not in visible(fixture.root) and 'Visible teaching' in visible(fixture.root)
fixture=Document();fixture.feed('<main><p data-fc-opening-placement="wide">Same exact authored teaching.</p><p data-fc-opening-placement="compact">Same exact authored teaching.</p><p data-fc-opening-placement="compact">Distinct retained compact teaching.</p><div hidden><p data-fc-opening-placement="wide">Only hidden wide teaching.</p></div><p data-fc-opening-placement="compact">Only hidden wide teaching.</p><p><span data-fc-wide-copy>Full title wording</span><span data-fc-compact-copy>Distinct compact title wording</span></p></main>')
t=visible(fixture.root);assert t.count('Same exact authored teaching.')==1 and 'Distinct retained compact teaching.' in t and t.count('Only hidden wide teaching.')==1 and 'Full title wording' in t and 'Distinct compact title wording' in t
route='/history/emma-hale-smith.html';d=doc(route);wide=[n for n in d.root.walk() if n.tag=='p' and n.attrs.get('data-fc-opening-placement')=='wide'];compact=[n for n in d.root.walk() if n.tag=='p' and n.attrs.get('data-fc-opening-placement')=='compact']
assert len(wide)==len(compact)==2
phrases=[clean(visible(n)) for n in wide];assert all(phrases) and len(set(phrases))==2 and all(not visible(n) for n in compact)
record=next(r for r in actual['records'] if r['url']==route);assert all(record['text'].count(p)==1 for p in phrases)
assert subprocess.check_output(['git','rev-parse','HEAD:answer-bank-data.js']).decode().strip()=='55b88b0e39926528cee5e23fabb5e93062d1abec'
assert (ROOT/'site-search-index.json').read_bytes()
print(json.dumps({'canonical_routes_including_search':len(routes|{'/search.html'}),'indexed_pages':len(actual['pages']),'records':len(actual['records']),'counts':counts,'gallery_artworks':len(art),'bank_blob':'55b88b0e39926528cee5e23fabb5e93062d1abec','index_sha256':hashlib.sha256((ROOT/'site-search-index.json').read_bytes()).hexdigest(),'direct_search_fallbacks':fallbacks,'result':'PASS CURRENT INDEX AND SOURCE DESTINATIONS'},indent=2))
