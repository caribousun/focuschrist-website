"""Gallery-only source discovery of exact already-public corrections.

The original owner integration and original-pixel validators are unmodified.
The adapter restores and validates the prior pinned Emma input only to check
lineage, then indexes the actual current source. The Levite branch preserves
the strict earlier original review and its two derivatives, and separately
checks the exact already-delivered successor pair. It never asserts missing
generated-original provenance or authorizes a new page or image publication.
"""
import base64
import hashlib
import json
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = 'docs/gallery-read-source-successors.json'
REGISTRY_SHA256 = '5ad4d78ee8d2912c18c3437832038b93869b012d28d4382199f99600ae2cc0be'

def sha(raw):
    return hashlib.sha256(raw).hexdigest()

def need(condition, message):
    if not condition:
        raise ValueError(message)

def records(root=ROOT):
    raw = (root / REGISTRY).read_bytes()
    need(sha(raw) == REGISTRY_SHA256, 'Unreviewed gallery-only successor registry')
    data = json.loads(raw)
    need(set(data) == {'emma','levite','others','analytical'}, 'Unexpected gallery successor routes')
    return data

def restore_emma_current(raw, rec):
    need(len(raw)==rec['current_bytes'] and sha(raw)==rec['current_sha256'], 'Unreviewed Emma current source')
    lines=raw.splitlines(keepends=True)
    reversals={p['line']:p for p in rec['editorial_reversal']}
    need(len(reversals)==len(rec['editorial_reversal']), 'Duplicate line reversal')
    for n, line in enumerate(lines,1):
        if n in reversals:
            p=reversals[n]
            need(sha(line)==p['current_sha256'], 'Emma editorial line drift')
            lines[n-1]=base64.b64decode(p['prior_b64'],validate=True)
        elif n in rec['crlf_lines']:
            need(line.endswith(b'\n') and not line.endswith(b'\r\n'), 'Emma line-ending mismatch')
            lines[n-1]=line[:-1]+b'\r\n'
    prior=b''.join(lines)
    need(len(prior)==rec['prior_bytes'] and sha(prior)==rec['prior_sha256'], 'Emma exact reviewed predecessor not recovered')
    return prior

def structural_nodes(raw):
    from owner_integration_contract import Document
    nodes=list(Document(raw.decode('utf-8')).root.walk())
    rows=[]
    for n in nodes:
        attrs=dict(n.attrs)
        if n.tag=='link' and attrs.get('href','').startswith('../site-system.css?v='):
            attrs['href']='../site-system.css'
        rows.append((n.tag,attrs))
    return rows

def gallery_emma_source(name,raw,root=ROOT):
    from owner_integration_contract import validate_file
    rec=records(root)['emma']
    need(name==rec['route'], 'Wrong Emma gallery scope')
    if sha(raw)!=rec['current_sha256']:
        validate_file(name,raw,root) # existing exact owner source rules
        return raw
    prior=restore_emma_current(raw,rec)
    need(structural_nodes(raw)==structural_nodes(prior), 'Emma successor changed source structure')
    validate_file(name,prior,root) # still executes exact owner source/assets review
    return raw # index CURRENT source only; never return reviewed historical bytes

def gallery_levite_delivery(key, owner, full, thumb, approved, root=ROOT):
    rec=records(root)['levite']
    if (key,owner,full,thumb)!=(rec['key'],rec['owner'],'/'+rec['current_asset'],'/'+rec['current_thumbnail']):
        return False
    # The caller executes the existing strict original lineage review and
    # checks both previous derivatives before invoking this exact exception.
    need(approved.get('original_sha256')==rec['prior_original_sha256'], 'Prior original lineage drift')
    for fld in ('asset','thumbnail'):
        old=rec['prior_'+fld]
        need(approved.get(fld)==old and approved.get(fld+'_sha256')==rec['prior_'+fld+'_sha256'], 'Prior reviewed derivative drift')
        need(sha((root/old).read_bytes())==rec['prior_'+fld+'_sha256'], 'Prior reviewed derivative bytes drift')
        need(sha((root/rec['current_'+fld]).read_bytes())==rec['current_'+fld+'_sha256'], 'Already-delivered successor bytes drift')
    return True


def restore_other_current(raw,rec):
    need(len(raw)==rec['current_bytes'] and sha(raw)==rec['current_sha256'], 'Unknown current gallery owner source')
    packed=base64.b64decode(rec['prior_zlib_b64'],validate=True)
    need(len(packed)<1024*1024, 'Oversize gallery source fixture')
    dec=zlib.decompressobj()
    prior=dec.decompress(packed,rec['prior_bytes']+1)
    need(dec.eof and not dec.unused_data and not dec.unconsumed_tail, 'Invalid gallery source fixture')
    need(len(prior)==rec['prior_bytes'] and sha(prior)==rec['prior_sha256'], 'Prior gallery source fixture mismatch')
    return prior

def nontext_structure(raw):
    # The exact hash pin already constrains every byte. This separate
    # structural comparison permits only text metadata edits, not URLs,
    # image paths, controls, scripts, element kinds, IDs or other attributes.
    out=[]
    for tag, attrs in structural_nodes(raw):
        attrs=dict(attrs)
        for field in ('alt','aria-label'):
            if field in attrs:attrs[field]='[prose]'
        if tag=='meta' and attrs.get('name',attrs.get('property','')) in ('description','og:description','og:title') and 'content' in attrs:
            attrs['content']='[prose]'
        out.append((tag,attrs))
    return out

def timeline_art_and_paths(raw):
    from owner_integration_contract import Document
    nodes=list(Document(raw.decode('utf-8')).root.walk())
    heroes=[(n.attrs.get('href'),n.attrs.get('data-hero-record')) for n in nodes if n.tag=='a' and 'data-hero-viewer' in n.attrs]
    selectors=[n for n in nodes if n.attrs.get('id')=='choose-timeline']
    need(len(selectors)==1,'Missing Timeline selector')
    cards=[]
    for n in selectors[0].walk():
        if n.tag!='article':continue
        links=[a for a in n.walk() if a.tag=='a']
        imgs=[a for a in n.walk() if a.tag=='img']
        need(len(links)==len(imgs)==1,'Timeline card image/control ambiguity')
        cards.append((links[0].attrs.get('href'),imgs[0].attrs.get('src')))
    need(len(heroes)==1 and len(cards)==5,'Timeline art/destination count changed')
    return heroes,cards

def gallery_owner_source(name,raw,root=ROOT):
    from owner_integration_contract import validate_file,HUB
    if name==HUB:
        return gallery_emma_source(name,raw,root)
    rec=records(root)['others'].get(name)
    if not rec or sha(raw)!=rec['current_sha256']:
        validate_file(name,raw,root)
        return raw
    prior=restore_other_current(raw,rec)
    if name=='timeline.html':
        need(timeline_art_and_paths(raw)==timeline_art_and_paths(prior),'Timeline gallery owner art or destination changed')
    else:
        need(nontext_structure(raw)==nontext_structure(prior),'Gallery owner source structure changed')
    validate_file(name,prior,root)
    return raw

def analytical_successor(path,raw,entry,root=ROOT):
    from evidences_visual_guides_qa import svg_errors
    from xml.etree import ElementTree as ET
    rec=records(root)['analytical'].get(path)
    if not rec or sha(raw)!=rec['current_sha256']:
        return False
    need(entry['asset']==path and entry['sha256']==rec['prior_sha256'],'Analytical predecessor review drift')
    prior=restore_other_current(raw,rec)
    need(not svg_errors(prior,entry),'Analytical reviewed predecessor invalid')
    current=dict(entry,sha256=rec['current_sha256'])
    need(not svg_errors(raw,current),'Analytical current exact source invalid')
    def texts(data):
        r=ET.fromstring(data)
        return [' '.join(' '.join(t.itertext()).split()) for t in r if t.tag.endswith(('text','title','desc'))]
    need(texts(prior)==texts(raw),'Analytical successor changed reviewed visible text')
    return True
