"""Search coverage, index safety and source visibility checks."""
import json
import sys
from urllib.parse import urlsplit, unquote, parse_qs
sys.dont_write_bytecode=True
from build_site_search import ROOT, build, visible
from answer_study_qa import Document
from owner_integration_contract import validate_current_adams
validate_current_adams(ROOT)

data=build()
actual=json.loads((ROOT/'site-search-index.json').read_text(encoding='utf-8'))
assert data==actual, 'Search index stale'
art_ids={x['id'] for x in json.loads((ROOT/'art-gallery.json').read_text(encoding='utf-8'))['artworks']}
cache={}
for record in data['records']:
    u=urlsplit(record['url']); assert not u.scheme and not u.netloc and u.path.startswith('/') and '..' not in u.path
    path=ROOT/u.path.lstrip('/'); assert path.is_file(),record['url']
    if u.path not in cache:
        d=Document();d.feed(path.read_text(encoding='utf-8'));cache[u.path]=d
    if u.fragment: assert unquote(u.fragment) in {n.attrs.get('id') for n in cache[u.path].root.walk()},record['url']
    if u.query: assert u.path=='/art-gallery.html' and parse_qs(u.query)['picture'][0] in art_ids
    if record.get('thumbnail'): assert (ROOT/record['thumbnail'].lstrip('/')).is_file()
for path in data['pages']+['/search.html','/404.html']:
    source=(ROOT/path.lstrip('/')).read_bytes()
    d=Document();d.feed(source.decode('utf-8'));nodes=list(d.root.walk())
    links=[n for n in nodes if 'data-site-search-trigger' in n.attrs]
    assert len(links)==1,path
    assert links[0].attrs.get('aria-label')=='Search focusChrist'
    search_version = '20261112-reviewed-answer-search-1' if path == '/search.html' else '20260919-focused-answers-1'
    assert any(n.tag=='script' and n.attrs.get('src','').endswith('site-search.js?v='+search_version) for n in nodes),path
    if path == '/search.html':
        scripts=[n.attrs.get('src','').split('?')[0] for n in nodes if n.tag=='script']
        required=['site-common.js','answer-bank-data.js','answer-bank-matcher.js','answer-bank-guards.js','site-search.js']
        assert [x for x in scripts if x in required] == required, 'Search must load the production reviewed-bank dependencies in order'
        assert any(n.tag=='script' and 'data-answer-bank-search' in n.attrs for n in nodes), 'Search bank marker missing'
    assert any(n.tag=='link' and n.attrs.get('href','').endswith('site-search.css?v=20260929-result-hitbox-1') for n in nodes),path
assert '/search.html' not in data['pages']
css=(ROOT/'site-search.css').read_text(encoding='utf-8')
assert '.fc-search-result h2 a {display:inline-block;' in css, 'Wrapped search titles must have one continuous clickable box'

fixture=Document();fixture.feed('<main><p>Visible teaching</p><nav>SECRET NAV</nav><dialog>SECRET DIALOG</dialog><div hidden>SECRET HIDDEN</div><script>SECRET SCRIPT</script><footer>SECRET FOOTER</footer><div aria-hidden="true">SECRET ARIA</div><div style="display:none">SECRET STYLE</div></main>')
assert 'SECRET' not in visible(fixture.root)
assert 'Visible teaching' in visible(fixture.root)

# Authored responsive placement copies count once without losing distinct words.
fixture=Document();fixture.feed('<main><p data-fc-opening-placement="wide">Same exact authored teaching.</p><p data-fc-opening-placement="compact">Same exact authored teaching.</p><p data-fc-opening-placement="compact">Distinct retained compact teaching.</p><div hidden><p data-fc-opening-placement="wide">Only hidden wide teaching.</p></div><p data-fc-opening-placement="compact">Only hidden wide teaching.</p><p><span data-fc-wide-copy>Full title wording</span><span data-fc-compact-copy>Distinct compact title wording</span></p></main>')
text=visible(fixture.root)
assert text.count('Same exact authored teaching.')==1
assert 'Distinct retained compact teaching.' in text
assert text.count('Only hidden wide teaching.')==1
assert 'Full title wording' in text and 'Distinct compact title wording' in text
for route in ('/history/emma-hale-smith.html','/art-study/the-living-christ.html','/answers/faith-in-jesus-christ-during-trials.html','/be-still-and-know.html','/timelines/world-and-scripture-timeline.html'):
    doc=cache[route]
    wide=[n for n in doc.root.walk() if n.tag=='p' and n.attrs.get('data-fc-opening-placement')=='wide']
    compact=[n for n in doc.root.walk() if n.tag=='p' and n.attrs.get('data-fc-opening-placement')=='compact']
    assert len(wide)==len(compact)==1,route
    phrase=' '.join(visible(wide[0]).split())
    assert phrase and not visible(compact[0]),route
    page=next(r for r in data['records'] if r['url']==route)
    assert page['text'].count(phrase)==1,(route,phrase)

# Authored note copies only suppress the exact same wide source text.
fixture=Document();fixture.feed('<main><p data-fc-authored-responsive-copy><span data-fc-wide-copy>Exact note words.</span><span data-fc-compact-copy>Different concise words.</span></p><p data-fc-authored-note-copy>Exact note words.</p><p data-fc-authored-note-copy>Distinct note words.</p><div hidden><p data-fc-authored-responsive-copy><span data-fc-wide-copy>Only hidden wide words.</span></p></div><p data-fc-authored-note-copy>Only hidden wide words.</p></main>')
text=visible(fixture.root)
assert text.count('Exact note words.')==1
assert 'Different concise words.' in text and 'Distinct note words.' in text
assert text.count('Only hidden wide words.')==1

print(f'SEARCH QA PASS: {len(data["pages"])} public pages, {len(data["records"])} valid destinations; hidden/internal content excluded')

