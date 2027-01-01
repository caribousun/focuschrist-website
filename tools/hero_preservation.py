"""Wyatt's mandatory hero preservation gate, 2026-12-31.
Compare independently recorded actual native data to canonical approved data.
Layout and artwork are separate authorities: an approved artwork repair never
authorizes frame, text, fade, or CTA changes. No route is silently omitted.
"""
from __future__ import annotations
import hashlib,re,json
from pathlib import Path
WIDTHS=(390,1366,1920)
GEOMETRY=('hero','title','intro','cta')
LAYOUT=('hero_presence','title_presence','cta_presence','hero_role','title_text','intro_text','cta_text','cta_href','fade','hero_frame_style','header_style','title_style','intro_style','cta_style')
ART=('responsive_source','source_sha256','natural_dimensions','art_viewer_href','alt','art_position')
def must(ok,msg):
 if not ok:raise ValueError(msg)
def sha(v):return isinstance(v,str) and bool(re.fullmatch('[a-f0-9]{64}',v))
def samebox(a,b):
 if a is None or b is None:return a==b
 return set(a)==set(b)=={'x','y','w','h'} and all(abs(a[k]-b[k])<=2 for k in a)
def check_gate(approved,candidate,scope,authorizations,review):
 """Native evidence contains per-route/width source hashes, actual boxes and pixel
 hashes. Artwork-repair authorizations are exact route/source only. A layout
 authorization must be a specific direct owner decision, never an art repair.
 """
 expected={(r,w) for r in scope for w in WIDTHS}
 def key(x):return (x['route'],x['width'])
 def index(rows):
  d={key(x):x for x in rows};must(len(d)==len(rows),'duplicate evidence row');return d
 a,b=index(approved),index(candidate);must(set(a)==set(b)==expected,'missing route/viewport evidence')
 rr=index(review);must(set(rr)==expected,'missing independently inspected native opening')
 for k in sorted(expected):
  x,y,z=a[k],b[k],rr[k];must(z.get('hero_verdict')=='PASS' and z.get('framing_verdict')=='PASS' and z.get('full_opening_verdict')=='PASS' and z.get('reviewer') in ('visual_art','visual_history','visual_answers','visual_core','visual_doctrine'),f'{k}: named visual review failed/missing')
  for item in (x,y):
   must(sha(item.get('screenshot_sha256')) and item.get('capture_kind')=='actual_native' and item.get('viewport')==[k[1],{390:844,1366:848,1920:1000}[k[1]]],f'{k}: native proof missing')
   for name in GEOMETRY+LAYOUT+ART:must(name in item,f'{k}: missing {name}')
  changes=[q for q in GEOMETRY if not samebox(x[q],y[q])]+[q for q in LAYOUT if x[q]!=y[q]]
  art=[q for q in ART if x[q]!=y[q]]
  if changes:
   grant=authorizations.get(k,{}).get('layout',{})
   must(grant.get('authority')=='Wyatt direct exact design decision' and grant.get('approved_candidate_sha256')==y['screenshot_sha256'] and grant.get('fields')==changes,f'{k}: unauthorized geometry/style/opening drift {changes}')
  if art:
   grant=authorizations.get(k,{}).get('art',{})
   must(grant.get('authority')=='Wyatt direct artwork correction scope' and grant.get('expected_source_sha256')==y['source_sha256'] and grant.get('fields')==art and z.get('focal_people_full') is True,f'{k}: unauthorized art or cropped subjects {art}')
  else:
   must(z.get('focal_people_full') is True or z.get('focal_disposition')=='exact approved intentional person-free or subject framing',f'{k}: unintended clipping')
  must(sha(z.get('reviewed_capture_sha256')) and z['reviewed_capture_sha256']==y['screenshot_sha256'],f'{k}: stale visual review')
 return {'policy':'FC-HERO-PRESERVATION-v1','result':'PASS','rows':len(expected),'scope':sorted(scope),'manifest_sha256':hashlib.sha256(json.dumps({'approved':approved,'candidate':candidate,'review':review},sort_keys=True,separators=(',',':')).encode()).hexdigest()}

def verify_native_manifest(m,scope,root,repo,trusted_baselines):
 """Production preflight wrapper, unlike fixture check_gate alone. Exact owner
 original baseline route mapping and checked-in candidate, actual image bytes
 and source assets, named review receipts. User art corrections may change only
 focal/source fields, not geometry/fade/CTA. Evidence collected concurrently.
 """
 import subprocess
 from PIL import Image
 P=Path(root).resolve()
 c=m['candidate'];must(all(re.fullmatch('[a-f0-9]{40}',c[k]) for k in ('commit','tree','parent')),'invalid candidate identity')
 def g(*a):return subprocess.check_output(['git','-C',repo,*a])
 must(g('rev-parse',c['commit']+'^{tree}').decode().strip()==c['tree'],'candidate tree mismatch')
 trusted=json.loads(Path(trusted_baselines).read_text());must(set(m['baseline_by_route'])==set(scope) and all(m['baseline_by_route'][r]==trusted.get(r) for r in scope),'missing or substituted independently approved baseline')
 def validate_refs(rows,approved):
  for r in rows:
   route=r['route'];target=m['baseline_by_route'][route] if approved else c
   must(r.get('commit')==target['commit'] and r.get('tree')==target['tree'],'native frame wrong exact candidate or baseline')
   f=(P/r['screenshot_ref']).resolve();must(f.is_relative_to(P) and f.is_file() and hashlib.sha256(f.read_bytes()).hexdigest()==r['screenshot_sha256'],'missing actual native screenshot bytes')
   with Image.open(f) as im:must(list(im.size)==r['viewport'],'native viewport mismatch')
   crop=(P/r['opening_crop_ref']).resolve();must(crop.is_relative_to(P) and crop.is_file() and hashlib.sha256(crop.read_bytes()).hexdigest()==r['opening_crop_sha256'],'missing actual opening crop bytes')
   box=r['opening_crop_box'];must(len(box)==4 and all(isinstance(v,int) for v in box) and 0<=box[0]<box[2]<=r['viewport'][0] and 0<=box[1]<box[3]<=r['viewport'][1],'invalid actual crop box')
   from PIL import ImageChops
   with Image.open(f) as full,Image.open(crop) as part:must(full.crop(box).size==part.size and ImageChops.difference(full.convert('RGB').crop(box),part.convert('RGB')).getbbox() is None,'opening crop not from actual native screenshot')
   if r['hero_presence']:
    must(r.get('actual_art_layers') and any(x['sha256']==r['source_sha256'] for x in r['actual_art_layers']),'image-bearing hero missing actual selected source layer')
    for asset in r['actual_art_layers']:
     raw=g('show',target['commit']+':'+asset['path'])
     must(hashlib.sha256(raw).hexdigest()==asset['sha256'],'rendered hero asset not exact Git bytes')
 for rows,ap in [(m['approved'],True),(m['candidate_native'],False)]:validate_refs(rows,ap)
 grants={}
 for q in m['authorizations']:
  key=(q['route'],q['width']);must(key not in grants and q['verified_owner_message_id'] and q['candidate']==c['commit'],'missing exact direct owner scope');grants[key]=q
 result=check_gate(m['approved'],m['candidate_native'],scope,grants,m['review'])
 for a,b in zip(sorted(m['approved'],key=lambda r:(r['route'],r['width'])),sorted(m['candidate_native'],key=lambda r:(r['route'],r['width']))):
  k=(a['route'],a['width'])
  if k not in grants:must(a['opening_crop_sha256']==b['opening_crop_sha256'] or any(x['route']==k[0] and x['width']==k[1] and x.get('explicit_actual_visual_equivalence') is True for x in m['review']),'unreviewed actual opening difference')
 result['manifest_sha256']=hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest();return result
