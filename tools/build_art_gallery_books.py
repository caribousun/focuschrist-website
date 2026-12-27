#!/usr/bin/env python3
"""Catalog artwork canons from the original image's caption/study, not gallery collection membership.

The same image can occur in multiple studies or teach from multiple standard works.
This small sidecar does not duplicate original captions, change artwork IDs, or replace
the gallery's canonical inventory. Use --check with the current gallery source tree.
"""
import argparse
import json
import re
from collections import Counter
from functools import lru_cache
from pathlib import Path
from urllib.parse import unquote, urlsplit

from lxml import html
from lxml.cssselect import CSSSelector

LABELS = {
    'ot': 'Old Testament', 'nt': 'New Testament', 'bofm': 'Book of Mormon',
    'dc-testament': 'Doctrine and Covenants', 'pgp': 'Pearl of Great Price'
}
BOOKS = {
    'ot': 'Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|[12] Samuel|[12] Kings|[12] Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song of Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi',
    'nt': 'Matthew|Mark|Luke|John|Acts|Romans|[12] Corinthians|Galatians|Ephesians|Philippians|Colossians|[12] Thessalonians|[12] Timothy|Titus|Philemon|Hebrews|James|[12] Peter|[123] John|Jude|Revelation',
    'bofm': '[1-4] Nephi|Jacob|Enos|Jarom|Omni|Words of Mormon|Mosiah|Alma|Helaman|Mormon|Ether|Moroni',
    'dc-testament': r'Doctrine\s*(?:and|&)\s*Covenants|D\s*&\s*C',
    'pgp': r'Moses|Abraham|Joseph Smith[\s–—-]+(?:History|Matthew)|Articles of Faith'
}
TEXT_RE = {
    key: re.compile(r'(?<![\w])(?:' + names + r')\s+\d{1,3}' + (r'(?!\d)' if key == 'dc-testament' else r'\s*:\s*\d'), re.I)
    for key, names in BOOKS.items()
}
# Section list is only for unambiguously single-canon, authored studies.
ROUTE_BOOK = {
    '/answers/what-is-the-book-of-mormon.html': 'bofm',
    '/book-of-mormon-evidences.html': 'bofm',
    '/jesus-christ/risen-savior-in-the-book-of-mormon.html': 'bofm',
    '/birth-of-christ.html': 'nt',
    '/jesus-christ/mortal-ministry.html': 'nt',
    '/jesus-christ/teachings-and-parables.html': 'nt',
    '/jesus-christ/miracles-and-compassion.html': 'nt',
    '/jesus-christ/redeemer-and-risen-lord.html': 'nt',
    '/timelines/life-of-christ-journey-map.html': 'nt',
    '/art-study/suffer-the-little-children.html': 'nt',
    '/art-study/the-good-shepherd.html': 'nt',
    '/answers/look-unto-me-doctrine-and-covenants-6-36.html': 'dc-testament',
    '/come-follow-me-2026-12-07.html': 'ot',
    '/come-follow-me-2026-12-14.html': 'ot',
}
# These image families have an explicit single-canon series or directly named passage.
IMAGE_PATTERNS = {
    'bofm': r'(?:^|/)(?:book-of-mormon(?:-stories|-evidences)?|bountiful)(?:[/.-]|$)|/(?:bn-|journey-family-(?:gate|nephi)\.webp|(?:\d{2}-)?(?:nephi|abinadi|abish|lamoni|moroni|enos)(?:-|\d))',
    'nt': r'(?:^|/)(?:birth-of-christ|parables)(?:[/.-]|$)|/(?:ask-nicodemus|ask-well|samaritans-stay)(?:-|\.)',
    'ot': r'/(?:psalms?|(?:\d-)?samuel|exodus|isaiah|genesis|job)(?:-|\d)',
    'pgp': r'/(?:moses|abraham)\d{1,2}(?:\D|$)|/(?:jsh|joseph-smith-history)(?:[/.-]|$)',
}
URL_CANON = re.compile(r'(?:/(?:study/scriptures|scripture-data)/|^\s*)(ot|nt|bofm|dc-testament|pgp)(?:[/\s]|$)', re.I)
NON_LOCAL = 'nav, footer, header, .fc-resource-card, [data-linked-picture-reference], [data-linked-study-reference]'
CAPTION = '[data-picture-panel-copy], figcaption, .fc-marriage-era__copy, .fc-foundation-card-copy'
SCENE = '.dc-scene, .dc-canon-panel, .dc-invite, .dc-return, .fc-marriage-era, article.joseph-life-scene, [data-study-story], details'
SECTION = 'section, .gc-intro'

def text_canons(s):
    return {k for k, exp in TEXT_RE.items() if exp.search(s or '')}

def parse_args():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    ap.add_argument('--catalog', type=Path)
    ap.add_argument('--crawl', type=Path, help='Saved public source pages, if a checkout is unavailable')
    ap.add_argument('--out', type=Path)
    ap.add_argument('--check', action='store_true')
    return ap.parse_args()

@lru_cache(maxsize=4096)
def css(s):
    return CSSSelector(s)

def pick(root, s):
    if root is None:
        return []
    # The gallery's authored trigger selectors can contain a quoted attribute inside :has().
    if ':has(' in s:
        start, inner = s.split(':has(', 1)
        return [n for n in css(start)(root) if css(inner[:-1])(n)]
    return css(s)(root)

def first(root, s):
    return next(iter(pick(root, s)), None)

def nearest(el, selector, wanted):
    if el is None:
        return None
    return next((p for p in el.iterancestors() if p in wanted[selector]), None)

def local_canons(el, skip):
    if el is None:
        return set()
    found = set()
    for node in el.iter():
        if node in skip or any(parent in skip for parent in node.iterancestors() if parent is not el):
            continue
        for attr, val in node.attrib.items():
            if attr in ('href', 'data-scripture', 'data-scripture-href', 'data-scripture-ref', 'data-scripture-source', 'data-source', 'data-reference'):
                found.update(m.group(1).lower() for m in URL_CANON.finditer(unquote(val)))
    # Only scoped authored text, not arbitrary site-wide references.
    if el.tag == 'figcaption' or 'data-picture-panel-copy' in el.attrib:
        found.update(text_canons(el.text_content()))
    return found

def main():
    a = parse_args()
    catalog_file = a.catalog or a.root / 'art-gallery.json'
    out = a.out or a.root / 'art-gallery-books.json'
    arts = json.loads(catalog_file.read_text())['artworks']
    art_router = a.root / 'art-study-router.js'
    router = art_router.read_text() if art_router.is_file() else ''
    raw_stories = re.search(r'const PICTURE_STORIES = (\{[\s\S]+?\n\s*\});', router)
    stories = json.loads(raw_stories[1]) if raw_stories else {}
    normalize = lambda s: re.sub(r'[\W_]+', '', s, flags=re.UNICODE).casefold()
    by_title = {normalize(k): {x.group(1) for u in v.get('sources', []) for x in URL_CANON.finditer(u.get('href',''))} for k,v in stories.items()}
    raw_aliases = re.search(r'const TITLE_ALIASES = (\{[\s\S]+?\n\s*\});', router)
    for raw, target in (json.loads(raw_aliases[1]).items() if raw_aliases else []):
        if normalize(target) in by_title:
            by_title[normalize(raw)] = by_title[normalize(target)]
        elif normalize(raw) in by_title:
            by_title[normalize(target)] = by_title[normalize(raw)]

    @lru_cache(maxsize=None)
    def load(page):
        dest=a.root / ('index.html' if page=='/' else page.lstrip('/'))
        if not dest.is_file() and a.crawl:
            p='/ ' if page=='/index.html' else page
            dest=a.crawl / ('focuschrist.com_.html' if p=='/ ' else 'focuschrist.com_'+p.lstrip('/').replace('/','_')+'.html')
        if not dest.is_file():
            return None, None, None, None
        d=html.parse(str(dest)).getroot()
        records={ (k,n.get(k)):n for k in ('data-artwork-detail-content','data-missionary-detail-content') for n in d.iter() if k in n.attrib }
        return d, {s:set(pick(d,s)) for s in (SCENE,SECTION)}, set(pick(d,NON_LOCAL)), records

    counts=Counter()
    tags={}
    unavailable=set()
    for art in arts:
        direct = art['title'] + ' ' + art.get('alt','')
        found = text_canons(direct)
        found.update(k for k, exp in IMAGE_PATTERNS.items() if re.search(exp, art['fullImage'],re.I))
        if set(art['categories']) & {'Church History','Pioneers'}:
            collections=set(art['categories']) & {'Church History','Pioneers'}
        else:
            collections=set()
        for occur in art['occurrences']:
            page=occur['page']
            if page in {'/answers/who-was-joseph-smith.html', '/joseph-smith-portrait-research.html', '/timelines/latter-day-saint-church-history-timeline.html'}:
                collections.add('Church History')
            if page == '/timelines/willie-and-martin-handcart-map.html':
                collections.add('Pioneers')
            if page in ROUTE_BOOK:
                found.add(ROUTE_BOOK[page])
            elif page == '/come-follow-me-2026-12-21.html':
                found.update({'ot','nt'})
            elif page.startswith('/jesus-christ/parables/'):
                found.add('nt')
            if occur['kind']=='legacy' or (occur['kind']=='gallery-only' and not occur.get('sourceHref')):
                found.update(by_title.get(normalize(occur.get('title',art['title'])), set()))
            root,sets,skip,records=load(page)
            if root is None:
                unavailable.add(page);continue
            if page == '/come-follow-me.html':
                # The current lesson changes weekly; derive the actual chapter
                # canon from the visible lesson metadata rather than hard-code a year.
                lesson = (root.xpath('string(//title)') + ' ' +
                          ' '.join(root.xpath('//meta[@name="description"]/@content')))
                for canon, names in BOOKS.items():
                    if re.search(r'(?<![\w])(?:'+names+r')\s+\d{1,3}(?!\d)', lesson, re.I):
                        found.add(canon)
            if occur['kind'] == 'gallery-only':
                # Standalone, reviewed scene/backgrounds have a real section link
                # instead of an original artwork trigger. Never treat page-wide
                # navigation or a previous gallery-only source as scripture evidence.
                origin = urlsplit(occur.get('sourceHref') or '')
                if origin.netloc or origin.scheme or (origin.path and origin.path != page):
                    raise RuntimeError('Unexpected gallery-only source: '+str(origin))
                if origin.fragment and origin.fragment not in {'main-content','weekly-reader','art-gallery','portrait-research','story-opening','main'}:
                    anchors = root.xpath('//*[@id=$anchor]', anchor=origin.fragment)
                    if len(anchors) != 1:
                        raise RuntimeError('Missing or ambiguous gallery-only anchor: '+page+'#'+origin.fragment)
                    local = local_canons(anchors[0], skip)
                    if len(pick(anchors[0], 'figure')) <= 2 and len(local) == 1:
                        found.update(local)
                counts['gallery-only source'] += 1
                continue
            try:
                el=first(root,occur['selector'])
            except Exception as e:
                raise RuntimeError(page+': '+occur['selector']) from e
            if el is None:
                counts['unmatched trigger']+=1;continue
            counts['matched trigger']+=1
            if occur['kind'] in ('artwork','missionary'):
                key='data-artwork-detail' if occur['kind']=='artwork' else 'data-missionary-detail'
                found.update(local_canons(records.get((key+'-content',el.get(key))), skip))
                continue
            if occur['kind'] in ('legacy','hero'):
                continue
            figure=next((n for n in el.iterancestors() if n.tag=='figure' or set(n.get('class','').split())&{'fc-marriage-era','fc-foundation-card'}),None)
            local=local_canons(first(figure,CAPTION) if figure is not None else None,skip)
            if not local:
                local=local_canons(nearest(el, SCENE, sets),skip)
            if not local:
                # A narrowly scoped passage may provide the artwork source. Do not
                # inherit general chapters or unrelated links on a mixed-canon page.
                sec=nearest(el, SECTION, sets)
                if sec is not None and len(pick(sec,'figure'))<=2:
                    fallback=local_canons(sec,skip)
                    if len(fallback)==1:
                        local=fallback
            found.update(local)
        labels=sorted({LABELS[k] for k in found} | collections)
        if labels:
            tags[art['id']]=labels
    if unavailable:
        raise SystemExit('Missing indexed source pages: '+', '.join(sorted(unavailable)))
    output=json.dumps({'version':1,'byArt':tags},ensure_ascii=False,separators=(',',':'))+'\n'
    print('Evidence:',dict(counts), 'Books:',dict(Counter(k for v in tags.values() for k in v)), 'Tagged',len(tags),'of',len(arts))
    if a.check:
        if out.read_text()!=output: raise SystemExit('Artwork book index needs regeneration')
    else: out.write_text(output)
if __name__=='__main__': main()

