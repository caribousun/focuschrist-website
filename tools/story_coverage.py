"""Owner mandated independent substantive-story artwork gate.
Backgrounds, hero art, tiny link thumbnails, and related-card navigation are
NOT foreground illustrations. A meaningful story beat needs explicit reviewed
disposition and actual visual evidence. No fabricated historical imagery.
"""
import hashlib,re,json
from pathlib import Path
def require(ok,msg):
 if not ok:raise ValueError(msg)
def hashfile(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def verify_story_coverage(manifest,scope,native_root):
 """Independent native census and per-unit visual checks. A release packet
 must cover every affected route with real candidate-bound native evidence.
 """
 require(set(manifest['routes'])==set(scope),'incomplete reviewed narrative route census')
 for name in ('candidate_commit','candidate_tree'):
  require(bool(re.fullmatch('[a-f0-9]{40}',manifest.get(name,'') or '')),'unbound exact candidate')
 base=Path(native_root).resolve()
 from PIL import Image
 def proof(x,viewport=None):
  p=(base/x['path']).resolve()
  require(p.is_relative_to(base) and p.is_file() and hashfile(p)==x['sha256'],'stale or absent actual proof')
  if viewport:
   require(x.get('width')==viewport and x.get('height')=={390:844,1366:848,1920:1000}[viewport],'wrong native viewport receipt')
   with Image.open(p) as im:require(im.size==(x['width'],x['height']),'non-screenshot or viewport mismatch')
  return p
 for route,record in manifest['routes'].items():
  units=record['units'];require(units,'no explicit story or utility disposition '+route)
  require(record.get('candidate_commit')==manifest['candidate_commit'] and record.get('candidate_tree')==manifest['candidate_tree'],'stale route census')
  require(record.get('independent_reviewer')=='reading_rhythm_gate','missing independent dedicated rhythm reviewer')
  require(record.get('actual_native_result') and record.get('review_verdict')=='PASS' and record.get('actual_native_width')==390,'missing settled phone prose/image census')
  raw=json.loads(proof(record['actual_native_result']).read_text())
  require(raw['candidate_commit']==manifest['candidate_commit'] and raw['candidate_tree']==manifest['candidate_tree'] and raw['route']==route and raw['width']==390 and raw.get('state')=='base','raw census exact candidate/route mismatch')
  raw_rows=raw['ordered_census'];require(raw_rows,'empty raw native narrative/utility census')
  raw_map={x['event_id']:x for x in raw_rows}
  require(len(raw_rows)==len(raw_map),'duplicate raw native event IDs')
  dispositions=record['dispositions'];dm={x['event_id']:x for x in dispositions}
  require(len(dispositions)==len(dm) and set(dm)==set(raw_map),'unreviewed or duplicate source/rendered events')
  events=record['flow_events'];em={x['event_id']:x for x in events};require(len(events)==len(em),'duplicate reviewed event')
  expected=[]
  for row in raw_rows:
   d=dm[row['event_id']];require(d['reviewer']=='reading_rhythm_gate' and d['verdict']=='PASS' and d['raw_identity_sha256']==row['identity_sha256'],'stale or missing independent classification')
   role=d['classification']
   if role in ('utility','caption','nav','hero','hidden-not-part-of-this-flow'):
    require(bool(d.get('reason')),'unexplained exclusion');require(role!='hidden-not-part-of-this-flow' or (not row['visible'] and (d.get('state_id') or d.get('responsive_duplicate_reason'))),'visible/uncatalogued prose marked hidden');continue
   expected.append(row['event_id']);require(row['event_id'] in em,'actual reading/art event omitted')
   e=em[row['event_id']]
   if role=='reading-paragraph':
    require(row['kind']=='p' and row['visible'] and e['type']=='reading-paragraph' and e['exact_anchor']==row['stable_selector'] and e['words']==row['words'] and e['phone_text_height']==row['phone_text_height'] and e.get('phone_text_lines')==row['phone_text_lines'],'actual paragraph measurement not preserved')
   elif role=='foreground-story':
    require(row['kind']=='foreground-candidate' and row['visible'] and row['natural_width']>0 and row['natural_height']>0 and bool(re.fullmatch('[a-f0-9]{64}',row.get('source_sha256') or '')) and e['type']=='foreground-story' and e.get('source_sha256')==row['source_sha256'],'actual decoded story artwork missing or wrong')
   elif role in ('heading','background'):require(e['type']==role,'wrong heading/background role')
   else:raise ValueError('unclassified native event '+role)
  require([x['event_id'] for x in events]==expected,'reviewed narrative flow order differs actual native sequence')
  require(not paragraph_art_cadence(events),f'foreground paragraph cadence failed on {route}: {paragraph_art_cadence(events)[:3]}')
  inventory=raw.get('expanded_inventory');require(isinstance(inventory,list),'missing actual expanded-control census')
  expanded=record.get('expanded_dispositions');require(isinstance(expanded,list),'missing expanded state review')
  inv={x['state_id']:x for x in inventory};ex={x['state_id']:x for x in expanded}
  require(len(inv)==len(inventory) and len(ex)==len(expanded) and set(inv)==set(ex),'unreviewed expanded reading or duplicate expanded control')
  for disp in dispositions:require(disp['classification']!='hidden-not-part-of-this-flow' or not disp.get('state_id') or disp['state_id'] in inv,'unknown hidden reading state')
  for key,item in inv.items():
   d=ex[key];require(d.get('reviewer')=='reading_rhythm_gate' and d.get('verdict')=='PASS','missing independent expanded-state disposition')
   if d.get('classification')=='utility':
    require(d.get('reason') and d.get('explicit_visual_review') is True,'unverified expanded utility exception');continue
   x=json.loads(proof(d['actual_native_result']).read_text())
   require(x.get('candidate_commit')==manifest['candidate_commit'] and x.get('candidate_tree')==manifest['candidate_tree'] and x.get('route')==route and x.get('state_id')==key and x.get('width')==390 and x.get('actual_opened') is True,'missing exact actual opened-state evidence')
   er=x.get('ordered_census',[]);require(er,'empty expanded narrative census');em={y['event_id']:y for y in er}
   xd=d.get('dispositions',[]);xm={y['event_id']:y for y in xd};require(len(em)==len(er) and len(xm)==len(xd) and set(em)==set(xm),'unreviewed expanded paragraph/art')
   seq=d['flow_events'];sm={y['event_id']:y for y in seq};wanted=[]
   for y in er:
    q=xm[y['event_id']];require(q['reviewer']=='reading_rhythm_gate' and q['verdict']=='PASS' and q['raw_identity_sha256']==y['identity_sha256'],'stale expanded event classification')
    role=q['classification']
    if role in ('utility','caption','nav','hero','hidden-not-part-of-this-flow'):
     require(q.get('reason'),'unexplained expanded exclusion');require(role!='hidden-not-part-of-this-flow' or (not y['visible'] and (q.get('state_id') or q.get('responsive_duplicate_reason'))),'visible/uncatalogued expanded prose marked hidden');require(role!='hidden-not-part-of-this-flow' or not q.get('state_id') or (q['state_id'] in inv and q['state_id']!=key),'unknown or self-referential hidden reading state');continue
    wanted.append(y['event_id']);require(y['event_id'] in sm,'expanded reading event omitted');ev=sm[y['event_id']]
    if role=='reading-paragraph':
     require(y['kind']=='p' and y['visible'] and ev['type']=='reading-paragraph' and ev['exact_anchor']==y['stable_selector'] and ev['words']==y['words'] and ev['phone_text_height']==y['phone_text_height'] and ev.get('phone_text_lines')==y['phone_text_lines'],'expanded paragraph differs native measurement')
    elif role=='foreground-story':require(y['kind']=='foreground-candidate' and y['visible'] and y['natural_width']>0 and y['natural_height']>0 and bool(re.fullmatch('[a-f0-9]{64}',y.get('source_sha256') or '')) and ev['type']=='foreground-story' and ev.get('source_sha256')==y['source_sha256'],'expanded actual art missing')
    else:require(role in ('heading','background') and ev['type']==role,'wrong expanded event classification')
   require(len(seq)==len(sm) and [ev['event_id'] for ev in seq]==wanted and not paragraph_art_cadence(seq),'expanded reading cadence/order failed '+key)

  seen=set()
  for unit in units:
   k=unit['stable_anchor'];require(k not in seen,'duplicate story anchor '+k);seen.add(k)
   require(unit.get('independent_reviewer') in ['reading_rhythm_gate','visual_art','visual_history','visual_doctrine','visual_answers','visual_core'],'missing independent story reviewer')
   require(unit.get('candidate_commit')==manifest['candidate_commit'] and unit.get('candidate_tree')==manifest['candidate_tree'],'stale story review')
   require(unit.get('verdict')=='PASS','unresolved story coverage '+route+'#'+k)
   if unit.get('kind')=='non-narrative':
    require(bool(unit.get('reason')) and unit.get('explicit_visual_review') is True,'missing meaningful non-narrative reason')
    continue
   require(unit.get('kind')=='substantial-story' and unit.get('decision') in ['foreground-required','existing-foreground-sufficient'],'unclassified substantive unit')
   art=unit.get('art') or [];require(art,'foreground story art missing '+route+'#'+k)
   for x in art:
    require(x.get('role')=='foreground-story' and x.get('same_unit') is True and x.get('semantic_fit')=='PASS' and x.get('focal_composition')=='PASS' and x.get('historical_and_likeness')=='PASS' and x.get('actual_native_visible') is True,'background/nav/incorrect/unverified image cannot satisfy story '+k)
    refs=x.get('viewport_evidence',[])
    require(len(refs)==3 and {r.get('width') for r in refs}=={390,1366,1920} and len({r['path'] for r in refs})==3,'missing distinct desktop/mobile evidence '+k)
    for ref in refs:proof(ref,ref['width'])
 return {'result':'PASS','route_count':len(scope),'manifest_sha256':hashlib.sha256(json.dumps(manifest,sort_keys=True,separators=(',',':')).encode()).hexdigest()}

def paragraph_art_cadence(events):
 """Ordered *actual narrative reading flow*, from native visible DOM. A
 foreground artwork follows at most two ordinary paragraphs, or a single
 long one. The screening threshold is deliberately transparent: >=75 words
 or >=240 CSS px of rendered 390px-phone reading text; independent reviewer
 can designate a visually long paragraph sooner. Do not treat scenery,
 decorative hero, linked navigation tiles, citations, labels, or captions
 as a foreground picture. Do not merge/unmerge words without Hannah.
 """
 outstanding=[];ordinary=[];due=False
 for i,e in enumerate(events):
  typ=e.get('type')
  if typ=='reading-paragraph':
   require(e.get('exact_anchor') and isinstance(e.get('words'),int) and e['words']>0 and isinstance(e.get('phone_text_height'),(int,float)),'invalid reading paragraph evidence')
   if due:
    outstanding.append({'after':ordinary[-1],'before':e['exact_anchor'],'reason':'foreground illustration missing before next narrative paragraph'})
    ordinary=[];due=False
   ordinary.append(e['exact_anchor'])
   long=e['words']>=75 or e.get('phone_text_lines',0)>=8 or e['phone_text_height']>=240 or e.get('independent_long') is True
   due=long or len(ordinary)>=2
  elif typ=='foreground-story':
   require(e.get('actual_native_visible') is True and e.get('semantic_fit')=='PASS' and e.get('historical_and_likeness')=='PASS' and e.get('focal_composition')=='PASS','invalid foreground art event')
   ordinary=[];due=False
  elif typ=='background' or typ=='heading' or typ=='utility':continue
  else:raise ValueError('unclassified reading flow event')
 if due:outstanding.append({'after':ordinary[-1],'reason':'foreground picture missing at end of reading flow'})
 return outstanding
