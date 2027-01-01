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
