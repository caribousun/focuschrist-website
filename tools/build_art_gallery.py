#!/usr/bin/env python3
"""Build the gallery index from original public artwork triggers, not copied panels.

Run after adding artwork. No descriptions or pills are duplicated: the original
page remains their authority. --check detects an out-of-date committed inventory.
"""
import hashlib
import json
import re
import sys
from pathlib import Path, PurePosixPath
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree as ET
sys.dont_write_bytecode = True
from answer_study_qa import Document
from build_jesus_journey import validate_artwork_review

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://focuschrist.com'

# Three exact reviewed replacements retain their existing story identities.
THREE_SOURCE_IDENTITIES = {
    ('/answers/faith-in-jesus-christ-during-trials.html', 'topic', 'a[href="../assets/page-art/christ-world/christ-homecoming-celebration-dorsal-20261011-full.webp"]:has(img[src="../assets/page-art/christ-world/christ-homecoming-celebration-dorsal-20261011-960.webp"])'): 'a[href="../assets/page-art/christ-world/christ-homecoming-celebration-full.webp"]:has(img[src="../assets/page-art/christ-world/christ-homecoming-celebration-960.webp"])',
    ('/birth-of-christ.html', 'topic', 'a[href="assets/page-art/birth-of-christ/13-shepherds-message-mixed-host-20261011-full.webp"]:has(img[src="assets/page-art/birth-of-christ/13-shepherds-message-mixed-host-20261011-800.webp"])'): 'a[href="assets/page-art/birth-of-christ/13-shepherds-message-full.webp"]:has(img[src="assets/page-art/birth-of-christ/13-shepherds-message-800.webp"])',
}
THREE_ART_IDENTITIES = {
    '/assets/page-art/home-seek-study-four-marks-20261011-full': '/assets/page-art/home-seek-study-remember',
    '/assets/page-art/christ-world/christ-homecoming-celebration-dorsal-20261011-full': '/assets/page-art/christ-world/christ-homecoming-celebration-full',
    '/assets/page-art/birth-of-christ/13-shepherds-message-mixed-host-20261011-full': '/assets/page-art/birth-of-christ/13-shepherds-message-full',
}


# Exact owner-approved Birth replacements retain existing shared story IDs.
BIRTH_REPLACEMENTS = {
    "07-zacharias-owner-20261011": "07-zacharias",
    "08-annunciation-owner-20261011": "08-annunciation",
}

def birth_source_identity(page, kind, selector):
    if page == '/birth-of-christ.html' and kind == 'topic':
        for current, previous in BIRTH_REPLACEMENTS.items():
            expected = 'a[href="assets/page-art/birth-of-christ/' + current + '-full.webp"]:has(img[src="assets/page-art/birth-of-christ/' + current + '-800.webp"])'
            if selector == expected:
                return selector.replace(current, previous)
    return selector

def birth_art_identity(identity):
    for current, previous in BIRTH_REPLACEMENTS.items():
        if identity == '/assets/page-art/birth-of-christ/' + current + '-full':
            return '/assets/page-art/birth-of-christ/' + previous + '-full'
    return identity



def text(node):
    return re.sub(r'\s+', ' ', node.text()).strip() if node else ''


def ancestors(node):
    while node.parent:
        node = node.parent
        yield node


def first(node, predicate):
    return next((n for n in node.walk() if predicate(n)), None) if node else None


def asset(page, value):
    if not value:
        return ''
    url = urlsplit(urljoin(ORIGIN + page, value))
    if url.netloc not in {'focuschrist.com', 'www.focuschrist.com'}:
        raise ValueError('Unexpected external artwork: ' + value)
    path = unquote(url.path)
    if Path(path).suffix.lower() == '.svg':
        from evidences_visual_guides_qa import records, svg_errors
        entry = next((e for e in records() if '/' + e['asset'] == path), None)
        if page != '/book-of-mormon-evidences.html' or not entry:
            raise ValueError('Unreviewed analytical SVG: ' + value)
        raw = (ROOT / path.lstrip('/')).read_bytes()
        if svg_errors(raw, entry):
            from gallery_current_delivery import analytical_successor
            if not analytical_successor(path.lstrip('/'),raw,entry,ROOT):
                raise ValueError('Unreviewed analytical SVG: ' + value)
        return path
    if Path(path).suffix.lower() not in {'.jpg', '.jpeg', '.png', '.webp', '.avif'}:
        raise ValueError('Artwork does not identify an image: ' + value)
    if not (ROOT / path.lstrip('/')).is_file():
        raise ValueError('Missing artwork: ' + path)
    return path


def attr(name, value):
    return '[' + name + '=' + json.dumps(value, ensure_ascii=False) + ']'


def stable(prefix, value):
    return prefix + hashlib.sha256(value.encode()).hexdigest()[:12]


def category(page):
    if page.startswith('/history/'):
        return 'Church History'
    if page.startswith('/answers/'):
        return 'Gospel Studies'
    if page.startswith('/art-study/') or page == '/art.html':
        return 'Art & Study'
    return {'/index.html': 'Home', '/missionary.html': 'Missionary Work',
            '/church-history.html': 'Church History', '/joseph-smith-likeness.html': 'Church History', '/pioneers.html': 'Pioneers',
            '/come-follow-me.html': 'Come, Follow Me', '/watch.html': 'Watch',
            '/about.html': 'About', '/ask.html': 'Ask', '/answers.html': 'Gospel Studies',
            '/general-conference.html': 'General Conference'}.get(page, 'Gospel Studies')


def gallery_source(name, raw, root=ROOT):
    """Index actual reviewed Emma owners; historical projections stay historical."""
    from owner_integration_contract import HUB, STORIES, CHART, INTRO, LANDING, validate_file
    if name in {HUB, CHART, INTRO, LANDING, *STORIES}:
        from gallery_current_delivery import gallery_owner_source
        return gallery_owner_source(name, raw, root)
    from artwork_display_delivery import inverse
    return inverse(name, raw)


def load_study_art_registry():
    path = ROOT / 'docs/gallery-study-art-registry.json'
    if not path.is_file():
        return {'version': 1, 'standalone': [], 'identityMigrations': [], 'categoryTags': {}}
    record = json.loads(path.read_text(encoding='utf-8'))
    if record.get('version') != 1:
        raise ValueError('Unknown gallery study art registry version')
    return record


def referenced_scene_asset(page, full):
    # The public source document or one of its local linked styles must actually
    # refer to the registered artwork. Responsive derivatives do not create
    # another art identity: the builder still groups by family and byte hash.
    raw = (ROOT / page.lstrip('/')).read_text(encoding='utf-8')
    paths = [(page, raw)]
    for href in re.findall(r'<link\b[^>]*?href=["\']([^"\']+\.css(?:\?[^"\']*)?)["\']', raw, re.I):
        url = urlsplit(urljoin(ORIGIN + page, href))
        if url.netloc not in {'focuschrist.com','www.focuschrist.com'}:
            continue
        path = ROOT / unquote(url.path).lstrip('/')
        if path.is_file(): paths.append((url.path, path.read_text(encoding='utf-8')))
    for source, body in paths:
        for value in re.findall(r'["\']([^"\'<>\s,]+\.(?:webp|jpg|jpeg|png|avif)(?:\?[^"\'<>\s,]*)?)["\']', body, re.I):
            url = urlsplit(urljoin(ORIGIN + source,value))
            if url.netloc in {'focuschrist.com','www.focuschrist.com'} and unquote(url.path) == full:
                return True
        if source == page:
            for value in re.findall(r'([^\s,"\']+\.(?:webp|jpg|jpeg|png|avif))\s+\d+w', body, re.I):
                url = urlsplit(urljoin(ORIGIN + page,value))
                if url.netloc in {'focuschrist.com','www.focuschrist.com'} and unquote(url.path) == full:
                    return True
    return False


def standalone_study_entries(registry,pages):
    for row in registry['standalone']:
        occur = row['occurrence']
        page = occur['page']
        if page not in pages or occur['kind'] != 'gallery-only' or occur.get('sensitiveGate'):
            raise ValueError('Invalid standalone artwork owner: ' + page)
        full = asset(page,row['fullImage']); thumb = asset(page,row['thumbnail'])
        origin = urlsplit(occur.get('sourceHref') or '')
        if origin.netloc or origin.scheme or (origin.path and origin.path != page):
            raise ValueError('Invalid standalone source destination: ' + page)
        if origin.path:
            if not referenced_scene_asset(page,full) and not referenced_scene_asset(page,thumb):
                raise ValueError('Standalone artwork is not referenced by actual source: ' + full)
            if origin.fragment:
                doc = Document()
                doc.feed((ROOT / page.lstrip('/')).read_text(encoding='utf-8'))
                if sum(n.attrs.get('id') == origin.fragment for n in doc.root.walk()) != 1:
                    raise ValueError('Missing or ambiguous standalone source anchor: ' + page + '#' + origin.fragment)
        elif not (row.get('retainedArtId') and occur.get('archiveReason')):
            raise ValueError('Unverified standalone archive entry: '+full)
        yield {'fullImage':full,'thumbnail':thumb,'title':row['title'],'alt':row['alt'],
               'category':row['category'],'categories':row['categories'],'occurrence':occur,
               'retainedArtId':row.get('retainedArtId')}


# Two exact current study figure links sit in otherwise excluded layout areas.
# Keep generic navigation and outside-main exclusions; permit these exact
# authored artwork triggers only, with the exact owner figure and container.
NATIVE_LAYOUT_EXCEPTIONS = {
    ('/book-of-mormon-evidences.html', 'assets/page-art/bom-evidences/translation.webp'): (
        'assets/page-art/bom-evidences/translation-960.webp', 'data-enriched-study-art', 'bom-translation', 'nav', 'class', 'fc-study-hub'),
    ('/pioneers.html', 'assets/page-art/visual-rhythm-journey/pioneers-traveler-full.webp'): (
        'assets/page-art/visual-rhythm-journey/pioneers-traveler-960.webp', 'data-topic-art', 'pioneers-traveler', 'section', 'id', 'guided-reflections'),
}


def native_layout_exception(page, node, parents, image):
    key = (page, node.attrs.get('href'))
    expected = NATIVE_LAYOUT_EXCEPTIONS.get(key)
    if not expected or node.tag != 'a' or not image or node.parent.tag != 'figure':
        return False
    thumb, attr_name, attr_value, tag, container_attr, container_value = expected
    if image.attrs.get('src') != thumb or node.parent.attrs.get(attr_name) != attr_value:
        return False
    if any(p.tag == 'dialog' or p.has('fc-resource-card') or 'data-linked-picture-reference' in p.attrs for p in parents):
        return False
    return any(p.tag == tag and (p.has(container_value) if container_attr == 'class' else p.attrs.get(container_attr) == container_value) for p in parents)


def build():
    registry = load_study_art_registry()
    pages = sorted({('/index.html' if urlsplit(x.text).path in {'', '/'} else urlsplit(x.text).path)
                    for x in ET.parse(ROOT / 'sitemap.xml').getroot().findall('{*}url/{*}loc')})
    pages = [p for p in pages if p != '/art-gallery.html' and (ROOT / p.lstrip('/')).is_file()]
    hero_text = (ROOT / 'hero-details.js').read_text(encoding='utf-8')
    hero_titles = {}
    for match in re.finditer(r"(?:^|\n)\s*(?:'([^']+)'|([\w-]+)):\s*\{\s*title:\s*'([^']+)'", hero_text):
        hero_titles[match[1] or match[2]] = match[3]
    journey_file=ROOT / 'docs/jesus-journey/artworks.json'
    journey=json.loads(journey_file.read_text(encoding='utf-8')) if journey_file.is_file() else {}
    entries = []
    seen_native_layout_exceptions = set()
    for page in pages:
        # Sacred Stories already has a separate reviewed runtime catalog with
        # stable art-sacred-* IDs; do not also index its 141 native figures.
        if page == '/art-study/sacred-stories.html':
            continue
        doc = Document()
        from artwork_display_delivery import inverse
        # Display-only Home sizes do not replace the gallery's full original.
        name = page.lstrip('/')
        if name == 'missionary.html':
            # The commission hand successor is a reviewed content delivery
            # change, not a presentation layer: the gallery records the
            # renditions the page actually serves, so parse it as served.
            doc.feed((ROOT / name).read_bytes().decode('utf-8'))
        else:
            doc.feed(gallery_source(name, (ROOT / name).read_bytes()).decode('utf-8'))
        nodes = list(doc.root.walk())
        page_title = text(first(doc.root, lambda n: n.tag == 'h1')) or text(first(doc.root, lambda n: n.tag == 'title')).split('|')[0].strip()
        records = {(key, n.attrs[key]): n for n in nodes for key in
                   ['data-artwork-detail-content', 'data-missionary-detail-content'] if key in n.attrs}
        for node in nodes:
            parents = list(ancestors(node))
            image = first(node, lambda n: n.tag == 'img')
            attrs = node.attrs
            layout_exception = native_layout_exception(page, node, parents, image)
            if any(p.tag == 'dialog' or p.has('fc-resource-card') or p.tag == 'nav' for p in parents) and not layout_exception:
                continue
            kind = ''
            record = None
            selector = ''
            title = ''
            full = ''
            thumb = image.attrs.get('src', '') if image else ''
            alt = attrs.get('data-full-image-alt') or (image.attrs.get('alt', '') if image else '')
            if node.tag == 'a' and 'data-hero-viewer' in attrs:
                kind = 'hero'
                full = attrs['href']
                selector = 'a[data-hero-viewer]' + attr('href', full)
                key = attrs.get('data-hero-record')
                if not key:
                    key = 'home' if node.has('fc-home-hero') or node.has('fc-answer-detail-hero') else Path(full).stem
                    key = {'missionary': 'mission', 'church-history': 'history'}.get(key, key)
                title = hero_titles.get(key, alt or page_title)
            elif node.tag == 'a' and ('data-artwork-detail' in attrs or 'data-missionary-detail' in attrs):
                kind = 'artwork' if 'data-artwork-detail' in attrs else 'missionary'
                key = 'data-artwork-detail' if kind == 'artwork' else 'data-missionary-detail'
                record = records.get((key + '-content', attrs[key]))
                if record is None:
                    raise ValueError(page + ': missing original panel record ' + attrs[key])
                selector = 'a' + attr(key, attrs[key])
                full = record.attrs.get('data-detail-full') or record.attrs.get('data-detail-image') or attrs.get('href')
                thumb = thumb or record.attrs.get('data-detail-image', '')
                title = text(first(record, lambda n: 'data-detail-title' in n.attrs))
                alt = record.attrs.get('data-detail-image-alt') or alt
            elif node.has('gallery-item') and image:
                kind = 'legacy'
                full = image.attrs.get('data-full-src') or thumb
                title = text(first(node, lambda n: n.has('caption'))) or alt
                selector = '.gallery-item:has(img' + attr('src', image.attrs['src']) + ')'
            elif node.tag == 'a' and image and 'href' in attrs and (any(p.tag == 'main' for p in parents) or layout_exception) and not any('data-linked-picture-reference' in p.attrs for p in parents) and (
                    node.parent.tag == 'figure' or node.has('fc-marriage-era__art') or node.has('fc-foundation-card__image')):
                kind = 'topic' if any(n.tag == 'script' and 'topic-artwork-details.js' in n.attrs.get('src', '') for n in nodes) else 'full'
                if kind == 'full' and 'data-full-image-viewer' not in attrs:
                    raise ValueError(page + ': artwork has no recognized native viewer: ' + attrs['href'])
                full = attrs['href']
                selector = 'a' + attr('href', full) + ':has(img' + attr('src', image.attrs['src']) + ')'
                if attrs.get('id'):
                    selector = 'a' + attr('id', attrs['id'])
                container = next((p for p in parents if p.tag == 'figure' or p.has('fc-marriage-era') or p.has('fc-foundation-card')), None)
                caption = first(container, lambda n: 'data-picture-panel-copy' in n.attrs) or first(container, lambda n: n.tag == 'figcaption' or n.has('fc-marriage-era__copy') or n.has('fc-foundation-card-copy'))
                heading = first(caption, lambda n: n.tag in {'h2', 'h3', 'h4', 'strong'})
                title = text(heading) or alt or page_title
            if not kind:
                continue
            if layout_exception:
                key = (page, attrs.get('href'))
                if key in seen_native_layout_exceptions:
                    raise ValueError('Ambiguous reviewed layout artwork: ' + str(key))
                seen_native_layout_exceptions.add(key)
            journey_figure=next((p for p in parents if 'data-journey-art' in p.attrs),None)
            if journey_figure is not None:
                key=journey_figure.attrs['data-journey-art']; approved=journey.get(key,{})
                if not approved.get('reviewed'):continue
                validate_artwork_review(key,approved,ROOT/'docs/jesus-journey')
                if approved.get('owner')!=page.lstrip('/'):
                    raise ValueError('Journey artwork has wrong discovery owner '+key)
                for field in ('asset','thumbnail'):
                    path=ROOT/approved[field]
                    if hashlib.sha256(path.read_bytes()).hexdigest()!=approved.get(field+'_sha256'):
                        raise ValueError('Changed journey discovery derivative '+key)
                if asset(page,full)!='/'+approved['asset'] or asset(page,thumb)!='/'+approved['thumbnail']:
                    from gallery_current_delivery import gallery_levite_delivery
                    if not gallery_levite_delivery(key,page.lstrip('/'),asset(page,full),asset(page,thumb),approved,ROOT):
                        raise ValueError('Journey figure and artwork registry disagree '+key)
            full = asset(page, full)
            sensitive_gate = attrs.get('data-sensitive-scene')
            if sensitive_gate:
                thumb = attrs['data-sensitive-preview']
            thumb = asset(page, thumb) if thumb else full
            title = title or alt or page_title
            entries.append({'fullImage': full, 'thumbnail': thumb, 'title': title, 'alt': alt or title,
                            'category': category(page), 'occurrence': {
                                'id': stable('source-', page + '|' + kind + '|' + birth_source_identity(page, kind, THREE_SOURCE_IDENTITIES.get((page, kind, selector), selector))),
                                'page': page, 'pageTitle': page_title, 'category': category(page), 'kind': kind, 'selector': selector, 'title': title,
                                **({'sensitiveGate': sensitive_gate} if sensitive_gate else {})}})
    # Independently reviewed background and gallery-only source records are
    # additive to the native trigger catalog. All original source review checks
    # above remain unchanged and still execute first.
    if seen_native_layout_exceptions != set(NATIVE_LAYOUT_EXCEPTIONS):
        raise ValueError('Missing exact reviewed layout artwork: ' + str(set(NATIVE_LAYOUT_EXCEPTIONS) - seen_native_layout_exceptions))
    entries.extend(standalone_study_entries(registry,pages))
    migrations = {(r['page'],r['kind'],r['selector'],r['fullImage']):r for r in registry['identityMigrations']}
    # Previously reused documentary sources are now pinned to their original
    # exact section. Match the old selector only where same page, art, kind and
    # known explicit migration agree, rather than rewriting arbitrary matches.
    for r in registry['identityMigrations']:
        if (r['page'],r['kind'],r['fullImage']) == (r['previousPage'],r['previousKind'],r['previousImage']) and r['selector'].startswith('#'):
            migrations[(r['page'],r['kind'],r['previousSelector'],r['fullImage'])] = r
    for entry in entries:
        occur = entry['occurrence']
        mig = migrations.get((occur['page'],occur['kind'],occur.get('selector'),entry['fullImage']))
        if mig:
            occur['id'] = mig['sourceId']
            occur['selector'] = mig['selector']
            entry['retainedArtId'] = mig['artId']
            # Reviewed gallery accessibility copy for the exact current delivered
            # art only. The original journey review and derivative checks above
            # still have to pass; this is not a pixel-lineage exception.
            if mig.get('galleryAlt'):
                correction = mig['galleryAlt']
                for field, key in (('fullImage', 'assetSha256'), ('thumbnail', 'thumbnailSha256')):
                    if hashlib.sha256((ROOT / entry[field].lstrip('/')).read_bytes()).hexdigest() != correction[key]:
                        raise ValueError('Changed gallery alt correction asset: ' + entry[field])
                entry['alt'] = correction['text']
        entry['categories'] = sorted(set(entry.get('categories',[entry['category']]) + registry['categoryTags'].get(entry['fullImage'],[])))
    # The full-size URL is authoritative; exact duplicate files share an identity too.
    # Numeric responsive suffixes are removed only for grouping matching image families.
    groups = {}
    identities = {}
    for entry in entries:
        path = entry['fullImage']
        family = re.sub(r'-\d{3,4}w?(?=\.[^.]+$)', '', path)
        # Artwork identities are URLs: keep slash semantics identical on every OS.
        family = str(PurePosixPath(family).with_suffix('')).lower()
        digest = hashlib.sha256((ROOT / path.lstrip('/')).read_bytes()).hexdigest()
        identity = identities.get(digest, family)
        identities[digest] = identity
        groups.setdefault(identity, []).append(entry)
    # Technical browsing derivatives are pinned to exact source bytes, with the
    # authoritative full artwork unchanged. Apply only after the identity grouping.
    preview_file = ROOT / 'assets/page-art/optimized-previews/manifest.json'
    previews = json.loads(preview_file.read_text(encoding='utf-8')) if preview_file.is_file() else {}
    def gallery_preview(original):
        row = previews.get(original)
        if not row or not row.get('gallery'):
            return original
        source = (ROOT / original.lstrip('/')).read_bytes()
        git_blob = hashlib.sha1(b'blob ' + str(len(source)).encode() + b'\0' + source).hexdigest()
        if git_blob != row['sourceSha']:
            return original  # a replaced original must never use a stale preview
        preview = row['preview']
        if hashlib.sha256((ROOT / preview.lstrip('/')).read_bytes()).hexdigest() != row['sha256']:
            raise ValueError('Changed optimized gallery preview: ' + preview)
        return preview

    artworks = []
    for identity, group in groups.items():
        # Prefer substantive study panels to the older Art drawer for duplicates.
        group.sort(key=lambda e: ({'artwork': 0, 'topic': 1, 'missionary': 2, 'hero': 3, 'legacy': 4, 'full': 5, 'gallery-only': 6}[e['occurrence']['kind']], e['occurrence']['page']))
        chosen = group[0]
        item = {key: chosen[key] for key in ['title', 'category', 'thumbnail', 'fullImage', 'alt']}
        item['thumbnail'] = gallery_preview(item['thumbnail'])
        if Path(chosen['fullImage']).suffix.lower() == '.svg':
            item['mediaType'] = 'analytical-svg'
            item['countsAsPhotographicArtwork'] = False
        retained = {e['retainedArtId'] for e in group if e.get('retainedArtId')}
        if len(retained) > 1:
            raise ValueError('Conflicting retained artwork IDs on duplicate source family: '+identity)
        item['id'] = next(iter(retained)) if retained else stable('art-', birth_art_identity(THREE_ART_IDENTITIES.get(identity, identity)))
        item['occurrences'] = list({e['occurrence']['id']: e['occurrence'] for e in group}.values())
        item['categories'] = sorted({c for e in group for c in e.get('categories',[e['category']])})
        artworks.append(item)
    artworks.sort(key=lambda item: (item['title'].casefold(), item['id']))
    occurrence_ids = [o['id'] for a in artworks for o in a['occurrences']]
    if len(occurrence_ids) != len(set(occurrence_ids)):
        raise ValueError('A source occurrence was assigned to multiple artworks')
    return {'version': 1, 'pages': pages, 'artworks': artworks,
            'stats': {'artworks': len(artworks), 'occurrences': len(occurrence_ids),
                      'byKind': {k: sum(e['occurrence']['kind'] == k for e in entries) for k in sorted({e['occurrence']['kind'] for e in entries})}}}


if __name__ == '__main__':
    output = json.dumps(build(), ensure_ascii=False, indent=2) + '\n'
    destination = ROOT / 'art-gallery.json'
    if '--check' in sys.argv:
        if not destination.is_file() or destination.read_text(encoding='utf-8') != output:
            raise SystemExit('Art gallery inventory is stale. Run python tools/build_art_gallery.py')
        print('Art gallery inventory is current.')
    else:
        destination.write_text(output, encoding='utf-8', newline='\n')
        print(json.loads(output)['stats'])

