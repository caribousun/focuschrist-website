"""Dedicated human/agent visual review of exact approved recurring character art.
No biometric identification, no inference from similarity scores. The named
independent reviewer actually compares pixels and verifies source references.
"""
from pathlib import Path
import hashlib,re,json,subprocess
from PIL import Image
def check(ok,msg):
 if not ok:raise ValueError(msg)
def sha(b):return hashlib.sha256(b).hexdigest()
def verify_likeness(manifest,expected_art_paths,artifact_root,repo):
 c=manifest['candidate'];check(all(re.fullmatch('[0-9a-f]{40}',c[k]) for k in ('commit','tree','parent')),'invalid candidate identity')
 def git(*a):return subprocess.check_output(['git','-C',repo,*a])
 check(git('rev-parse',c['commit']+'^{tree}').decode().strip()==c['tree'] and git('rev-parse',c['commit']+'^').decode().strip()==c['parent'],'candidate tree or approved baseline parent mismatch')
 registry=json.loads(git('show',c['parent']+':docs/approved-character-identities.json'))
 locked={x['character']:x for x in registry['characters'] if x.get('owner_identity_locked') and x.get('reuse_allowed_with_required_research') and x.get('reference')}
 root=Path(artifact_root).resolve()
 def receipt(ref):
  f=(root/ref['path']).resolve();check(f.is_relative_to(root) and f.is_file() and sha(f.read_bytes())==ref['sha256'],'actual original receipt missing or stale')
  return json.loads(f.read_text())
 rows=manifest['artworks'];check(len(rows)==len({x['path'] for x in rows}) and {x['path'] for x in rows}==set(expected_art_paths),'unreviewed added or modified artwork')
 for r in rows:
  check(r['candidate_commit']==c['commit'] and r['candidate_tree']==c['tree'],'stale likeness review')
  raw=git('show',c['commit']+':'+r['path']);check(sha(raw)==r['art_sha256'],'art bytes changed since comparison')
  check(r['reviewer']=='likeness_gate' and r['verdict']=='PASS' and r['actual_finished_pixels_reviewed'] is True,'missing independent actual likeness clearance')
  check(r['historical_reviewer'] in ('visual_history','visual_doctrine','visual_art') and r['historical_verdict']=='PASS','missing independent historical/visual check')
  check(r['composition_verdict']=='PASS' and r['anatomy_verdict']=='PASS' and r['distinct_asset_verdict']=='PASS','unresolved image issue')
  persons=r['recurring_characters']
  if not persons:check(r['identity_disposition']=='no recurring named character depicted' and bool(r['reason']),'unreviewed unidentified depiction')
  common_final=receipt(r['final_visual_review_receipt']);check(common_final.get('reviewer')=='likeness_gate' and common_final.get('verdict')=='PASS' and common_final.get('candidate_commit')==c['commit'] and common_final.get('art_sha256')==r['art_sha256'] and common_final.get('actual_review_image_sha256')==r['actual_review_image']['sha256'],'common independent finished image receipt absent or stale')
  for person in persons:
   entry=locked.get(person['character']);check(entry and person['reference_path']==entry['reference']['asset'] and person['reference_sha256']==entry['reference']['sha256'] and person['reference_authority']=='owner-approved locked identity','non-approved or research-only identity reference')
   if entry.get('role_in_reference'):check(person.get('role_in_reference')==entry['role_in_reference'],'incorrect named identity within approved reference scene')
   ref=git('show',c['parent']+':'+person['reference_path']);check(sha(ref)==person['reference_sha256'] and sha(git('show',c['commit']+':'+person['reference_path']))==person['reference_sha256'],'identity reference bytes not exact approved locked asset')
   check(person.get('actual_prompt_reference_sha256')==person['reference_sha256'],'wrong actual generation identity input')
   pre=receipt(person['independent_preflight_receipt']);final=receipt(person['exact_final_pixel_receipt'])
   check(pre.get('reviewer')=='likeness_gate' and pre.get('verdict')=='PASS' and pre.get('reference_sha256')==person['reference_sha256'] and pre.get('prompt_sha256')==r.get('prompt_sha256') and pre.get('historical_review')=='PASS','precreation receipt not exact or not named')
   check(final.get('reviewer')=='likeness_gate' and final.get('verdict')=='PASS' and final.get('reference_sha256')==person['reference_sha256'] and final.get('art_sha256')==r['art_sha256'] and final.get('candidate_commit')==c['commit'],'finished actual pixel receipt not exact or not named')
   check(person['visual_comparison']=='PASS' and person['face']=='PASS' and person['age']=='PASS' and person['body_proportions']=='PASS' and person['period_clothing']=='PASS','recurring likeness material mismatch')
   check(person.get('scar_disposition') in ('not-applicable','faithful-visible-marks','hands-not-visible-scene-not-claiming-marks'),'missing post-resurrection mark review')
  proof=(Path(artifact_root)/r['actual_review_image']['path']).resolve()
  check(proof.is_relative_to(Path(artifact_root).resolve()) and proof.is_file() and sha(proof.read_bytes())==r['actual_review_image']['sha256'],'actual paired visual review image missing')
  with Image.open(proof) as im:im.verify()
  refs=r.get('native_viewport_evidence',[]);check(len(refs)==3 and {x.get('width') for x in refs}=={390,1366,1920} and len({x['path'] for x in refs})==3,'missing distinct actual responsive art placement proof')
  for x in refs:
   f=(Path(artifact_root)/x['path']).resolve();check(f.is_relative_to(Path(artifact_root).resolve()) and f.is_file() and sha(f.read_bytes())==x['sha256'],'stale actual art placement screenshot')
   with Image.open(f) as im:check(im.size==(x['width'],{390:844,1366:848,1920:1000}[x['width']]),'wrong art placement viewport')
   actual=receipt(x['native_result']);check(actual.get('candidate_commit')==c['commit'] and actual.get('candidate_tree')==c['tree'] and actual.get('width')==x['width'] and actual.get('rendered_asset_path')==r['path'] and actual.get('rendered_asset_sha256')==r['art_sha256'] and actual.get('actual_visible') is True and actual.get('screenshot_sha256')==x['sha256'],'native screenshot not bound to actual placed artwork')
 return {'policy':'FC-LIKENESS-v1','result':'PASS','candidate_commit':c['commit'],'candidate_tree':c['tree'],'artwork_count':len(rows),'manifest_sha256':sha(json.dumps(manifest,sort_keys=True,separators=(',',':')).encode())}
