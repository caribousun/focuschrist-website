#!/usr/bin/env python3
"""Deterministic public-content search index. --check blocks stale releases."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit, quote, unquote
from xml.etree import ElementTree as ET
sys.dont_write_bytecode = True
from answer_study_qa import Document

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = {'script', 'style', 'nav', 'footer', 'dialog', 'template', 'noscript', 'form', 'button'}

def source_hidden(n):
    return (n.tag in EXCLUDED or 'hidden' in n.attrs or n.attrs.get('aria-hidden') == 'true'
            or re.search(r'display\s*:\s*none', n.attrs.get('style', ''))
            or any(k in n.attrs for k in ('data-artwork-detail-content', 'data-missionary-detail-content')))

def _authored_source_text(n):
    if source_hidden(n): return ''
    return ' '.join(c if isinstance(c, str) else _authored_source_text(c) for c in n.content)

def _identical_authored_compact_paragraph(n):
    """A CSS-responsive placement copy is not a second search passage.
    Only suppress an explicitly marked compact paragraph when this same document
    contains its identical, visible-in-source wide counterpart. Distinct compact
    wording, unpaired paragraphs, hidden wide text and ordinary content remain.
    """
    if n.tag != 'p' or n.attrs.get('data-fc-opening-placement') != 'compact':
        return False
    text = clean(_authored_source_text(n))
    if not text:
        return False
    root = n
    while root.parent is not None:
        root = root.parent
    for wide in root.walk():
        if (wide.tag != 'p' or wide.attrs.get('data-fc-opening-placement') != 'wide'
                or clean(_authored_source_text(wide)) != text):
            continue
        ancestor = wide
        while ancestor is not None and not source_hidden(ancestor):
            ancestor = ancestor.parent
        if ancestor is None:
            return True
    return False

def _identical_authored_note_copy(n):
    """Suppress only an explicitly authored mobile note that repeats the exact
    visible-in-source wide span of this same document. Distinct notes remain."""
    if n.tag != 'p' or 'data-fc-authored-note-copy' not in n.attrs:
        return False
    text = clean(_authored_source_text(n))
    if not text:
        return False
    root = n
    while root.parent is not None:
        root = root.parent
    for wide in root.walk():
        if wide.tag != 'span' or 'data-fc-wide-copy' not in wide.attrs or clean(_authored_source_text(wide)) != text:
            continue
        parent = wide.parent
        if parent is None or parent.tag != 'p' or 'data-fc-authored-responsive-copy' not in parent.attrs:
            continue
        ancestor = wide
        while ancestor is not None and not source_hidden(ancestor):
            ancestor = ancestor.parent
        if ancestor is None:
            return True
    return False

def hidden(n):
    return source_hidden(n) or _identical_authored_compact_paragraph(n) or _identical_authored_note_copy(n)

def visible(n):
    if hidden(n): return ''
    return ' '.join(c if isinstance(c, str) else visible(c) for c in n.content)

def clean(s): return re.sub(r'\s+', ' ', s).strip()

def category(path):
    if path.startswith('/answers/'): return 'Answer'
    if path.startswith('/art-study/') or path in {'/art.html', '/art-gallery.html'}: return 'Art'
    if path.startswith('/history/') or path in {'/church-history.html', '/joseph-smith-likeness.html', '/pioneers.html'}: return 'History'
    if path == '/watch.html': return 'Watch'
    return 'Study'

# These two route documents intentionally have a client-populated event-pane
# <main>; their authored heading and overview sit outside it. Only index that
# existing public HTML, never the dynamic event payload or a new answer source.
_AUTHORED_TIMELINE_OVERVIEWS = {
    '/timelines/latter-day-saint-church-history-timeline.html': 'history-journey-overview',
    '/timelines/life-of-christ-journey-map.html': 'life-journey-overview',
}

def page_search_text(path, main, nodes):
    if path not in _AUTHORED_TIMELINE_OVERVIEWS:
        return clean(visible(main))
    headers = [n for n in nodes if n.tag == 'header' and
               {'fc-page-intro', 'timeline-life-intro'} <= set(n.attrs.get('class', '').split())]
    overviews = [n for n in nodes if n.tag == 'section' and
                 n.attrs.get('id') == _AUTHORED_TIMELINE_OVERVIEWS[path]]
    if len(headers) != 1 or len(overviews) != 1:
        raise ValueError('Authored timeline heading/overview changed: ' + path)
    return clean(' '.join((visible(headers[0]), visible(overviews[0]), visible(main))))

def build():
    pages = sorted({('/index.html' if urlsplit(x.text).path in {'','/'} else urlsplit(x.text).path) for x in ET.parse(ROOT/'sitemap.xml').getroot().findall('{*}url/{*}loc')})
    pages = [p for p in pages if p != '/search.html']
    records = []
    # Preserve previously indexed, still-valid deep links even when a heading
    # has moved into a header, details panel, or compatibility anchor.
    # The retained list stores URLs only; every title and passage comes from
    # today's public HTML. Missing anchors are never indexed.
    retained_path = ROOT/'tools/site-search-retained-anchors.json'
    retained = json.loads(retained_path.read_text(encoding='utf-8'))['urls'] if retained_path.exists() else []
    retained_by_path = {}
    for destination in retained:
        u=urlsplit(destination)
        if u.scheme or u.netloc or u.query or not u.fragment or u.path not in pages:
            continue
        retained_by_path.setdefault(u.path, []).append(destination)
    for path in pages:
        doc = Document(); doc.feed((ROOT/path.lstrip('/')).read_text(encoding='utf-8'))
        nodes = list(doc.root.walk())
        h1 = next((n for n in nodes if n.tag == 'h1'), None)
        title_node = next((n for n in nodes if n.tag == 'title'), h1)
        title = clean(visible(title_node)).split('|')[0].strip() if title_node else path
        meta = next((n.attrs.get('content','') for n in nodes if n.tag == 'meta' and n.attrs.get('name') == 'description'), '')
        body = next((n for n in nodes if n.tag == 'body'), doc.root)
        main = next((n for n in nodes if n.tag == 'main'), body)
        search_keywords = next((n.attrs.get('content', '') for n in nodes if n.tag == 'meta' and n.attrs.get('name') == 'keywords'), '')
        if path == '/come-follow-me.html':
            search_keywords += " find this week's lesson current week weekly study"
        if re.fullmatch(r'/come-follow-me-\d{4}-\d{2}-\d{2}\.html', path):
            search_keywords += ' archived past week'
        if path.startswith('/come-follow-me') and path.endswith('.html'):
            # The actual official manual destinations establish the year and
            # testament, not a stale page title or a hardcoded study year.
            for n in nodes:
                if n.tag != 'a': continue
                m=re.search(r'/come-follow-me-for-home-and-church-(old-testament|new-testament|book-of-mormon|doctrine-and-covenants)-(\d{4})(?:[/?#]|$)', n.attrs.get('href',''))
                if m:
                    search_keywords += ' ' + m.group(2) + ' ' + m.group(1).replace('-',' ') + ' schedule'
                    break
        base = {'url':path, 'title':title, 'pageTitle':title, 'category':category(path), 'keywords':clean(Path(path).stem.replace('-',' ') + ' ' + search_keywords)}
        records.append(dict(base, text=page_search_text(path, main, nodes), excerpt=clean(meta)))
        used = set()
        for heading in nodes:
            if heading.tag not in {'h2','h3'}: continue
            lineage=[]; n=heading
            while n: lineage.append(n); n=n.parent
            if any(hidden(n) for n in lineage): continue
            # An explicit heading ID or the nearest named section is a durable destination.
            target = next((n for n in lineage if n.attrs.get('id') and (n is heading or n.tag in {'section','article'})), None)
            if not target or target.attrs['id'] in used: continue
            used.add(target.attrs['id'])
            # These retained bookmarks now forward to their own complete studies.
            if path == '/church-history.html' and target.attrs['id'] in {
                'aaronic-priesthood-restoration', 'melchizedek-priesthood-restoration'
            }: continue
            if target.tag in {'section','article'}:
                bodytext = clean(visible(target))
            else:
                # A heading directly in main must not borrow the whole page's text.
                following = heading.parent.children[heading.parent.children.index(heading)+1:]
                parts=[]
                for sibling in following:
                    if sibling.tag in {'h1','h2','h3'} and int(sibling.tag[1]) <= int(heading.tag[1]): break
                    parts.append(visible(sibling))
                bodytext=clean(' '.join(parts))
            headingtext = clean(visible(heading))
            if not bodytext or not headingtext: continue
            if bodytext.startswith(headingtext): bodytext=bodytext[len(headingtext):].strip()
            records.append(dict(base, url=path+'#'+quote(target.attrs['id']),title=headingtext,text=bodytext,excerpt='',keywords=clean(target.attrs['id'].replace('-',' ')+' '+next((n.attrs['data-search-keywords'] for n in lineage if n.attrs.get('data-search-keywords')), ''))))
        # Keep the visible content reached by older working public anchors.
        # Each compatibility row is rebuilt from the matching current source,
        # never copied from a stale prior index. A heading can live in a
        # header wrapper, while an article's descriptive heading may be in
        # the parent details summary.
        indexed = {r['url'] for r in records if r['url'].split('#')[0] == path}
        for destination in sorted(set(retained_by_path.get(path, []))):
            if destination in indexed: continue
            target_id=unquote(urlsplit(destination).fragment)
            matched=[n for n in nodes if n.attrs.get('id')==target_id]
            if len(matched)!=1: continue
            target=matched[0]
            context=target
            if target.tag in {'h2','h3','h4','span'}:
                # A heading/legacy marker needs its surrounding actual prose.
                context=target.parent or target
                while context.parent and context.tag not in {'main','body'} and len(clean(visible(context))) <= len(clean(visible(target)))+35:
                    context=context.parent
            if target.tag=='article' and target.parent and target.parent.tag=='details':
                context=target.parent
            if target.tag=='a':
                # The public anchor itself is a navigable link. Include its
                # actual label, not the old story wording from the index.
                context=target
            if hidden(context): continue
            if target.tag in {'h2','h3','h4','a'}:
                headingtext=clean(visible(target))
            else:
                h=next((n for n in context.walk() if n.tag in {'h2','h3','h4'} and not hidden(n)),None)
                if not h and context.tag=='details':
                    h=next((n for n in context.children if n.tag=='summary'),None)
                if not h and target.tag=='p':
                    h=next((n for n in target.children if n.tag in {'strong','b'}),None)
                headingtext=clean(visible(h)) if h else clean(visible(target))[:100]
            bodytext=clean(visible(context))
            if bodytext.startswith(headingtext): bodytext=bodytext[len(headingtext):].strip()
            if not headingtext: continue
            if not bodytext: bodytext=headingtext
            # The current generator may also find the new heading ID inside
            # the retained reading panel. Prefer the stable panel URL when
            # both titles and the actual ancestor relation agree. This avoids
            # creating a second result for the same reading, not removing the
            # source section or its heading/bookmark.
            redundant = destination+'-title'
            if redundant in indexed:
                child=next((n for n in target.walk() if n.attrs.get('id')==target_id+'-title'),None)
                existing=next((r for r in records if r['url']==redundant),None)
                if child is not None and existing is not None and existing['title']==headingtext:
                    records=[r for r in records if r['url']!=redundant]
                    indexed.discard(redundant)
            records.append(dict(base, url=destination,title=headingtext,text=bodytext,excerpt='',keywords=clean(target_id.replace('-',' '))))
            indexed.add(destination)
    # Artwork routes use the existing gallery's own stable picture IDs and detail panels.
    gallery=json.loads((ROOT/'art-gallery.json').read_text(encoding='utf-8'))
    for art in gallery['artworks']:
        records.append({'url':'/art-gallery.html?picture='+quote(art['id']), 'title':art['title'],
                        'pageTitle':'Art Gallery','category':'Art','text':art['alt'], 'excerpt':art['alt'],
                        'thumbnail':art['thumbnail']})
    if len({r['url'] for r in records}) != len(records): raise ValueError('Duplicate search destinations')
    return {'version':1, 'pages':pages, 'records':records}

if __name__ == '__main__':
    result=json.dumps(build(),ensure_ascii=False,separators=(',',':'))+'\n'
    target=ROOT/'site-search-index.json'
    if '--check' in sys.argv:
        if not target.exists() or target.read_text(encoding='utf-8') != result:
            raise SystemExit('Search index is stale. Run python tools/build_site_search.py and review the changes.')
        print('SEARCH INDEX PASS: public pages, sections and artwork are current')
    else:
        target.write_text(result,encoding='utf-8',newline='\n'); print('Built site-search-index.json')
