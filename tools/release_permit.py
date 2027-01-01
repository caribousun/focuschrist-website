#!/usr/bin/env python3
"""Create a screened minimal permit from a real PASS report; or validate deploy checkout.
Detailed reviewer receipts, user messages and screenshots stay private in Brain/board.
This is an evidence control, not a claim of cryptographic reviewer authentication.
The prepublish script must be run against verified original receipts. GitHub workflow
rejects missing/stale permits and any additional change after exact candidate review.
"""
import argparse,hashlib,json,re,subprocess,sys
from pathlib import Path

POLICY='FC-GATES-20261231-v1'
GATES=['G0','G1','G2','G3','G4','G5','G6','G7','G8']
OWNERS=['visual_core','visual_doctrine','visual_art','visual_answers','visual_history','visual_doctrine','visual_doctrine','visual_core','visual_core']
PERMIT='docs/release-gate-permit.json'

def sha(s,n):return isinstance(s,str) and bool(re.fullmatch(r'[0-9a-f]{'+str(n)+r'}',s))
def check(ok,err):
    if not ok:raise ValueError(err)
def git(*args):return subprocess.check_output(['git',*args],text=True).strip()
GUARD_ONLY={'tools/release_permit.py','tools/hero_preservation.py','tools/story_coverage.py','tools/likeness_evidence.py'}
def current_routes(commit):
    import xml.etree.ElementTree as ET, urllib.parse
    raw=subprocess.check_output(['git','show',commit+':sitemap.xml'])
    paths=set()
    for node in ET.fromstring(raw).iter():
        if node.tag!='{http://www.sitemaps.org/schemas/sitemap/0.9}loc' or not node.text:continue
        u=urllib.parse.urlsplit(node.text)
        if u.hostname not in ('focuschrist.com','www.focuschrist.com'):continue
        path=u.path.lstrip('/') or 'index.html'
        if path.endswith('.html'):paths.add(path)
    check(len(paths)>0,'canonical sitemap route census absent')
    return paths
def affected_paths(baseline,commit):
    paths=set(git('diff','--name-only',baseline,commit).splitlines())
    return paths
def affected_routes(paths,baseline,commit):
    routes=current_routes(commit)
    previous=current_routes(baseline)
    unknown={p for p in paths if p.endswith('.html') and not p.startswith(('docs/','tools/','.github/')) and p not in routes}
    check(not unknown,'changed public HTML absent from current canonical sitemap: '+', '.join(sorted(unknown)))
    check(not(previous-routes),'removal of previously canonical pages requires separate explicit disposition')
    direct={p for p in paths if p in routes}
    # Existing shared code/asset mutations can affect every route. Added assets
    # without prior content may only enter through exact referring HTML or Gallery.
    changed=git('diff','--name-status',baseline,commit).splitlines()
    for row in changed:
        status,path=row.split('	')[:2]
        if path in GUARD_ONLY or path.startswith(('docs/','tools/','.github/')):continue
        if path.endswith(('.css','.js')) or path=='sitemap.xml' or ('answer-bank' in path):return routes
        if path.startswith('assets/') and status!='A':return routes
        if path in ('art-gallery.json','art-gallery-books.json'):direct.update(r for r in ('art-gallery.html','search.html') if r in routes)
    if any(p.startswith('assets/') for p in paths):
        # Every added public art path needs a changed owning page or an explicit
        # Gallery registry change. Existing shared unchanged HTML cannot refer to
        # brand new paths; fail closed if no owning route or Gallery entry.
        check(bool(direct),'added art has no reviewed public scope')
    check(direct,'no canonical public route in visual/content release')
    return direct
def proof_scope(r,c):
    check(isinstance(r,dict),'gate proof missing')
    check(r.get('candidate_commit')==c['commit'] and r.get('candidate_tree')==c['tree'],'stale exact gate evidence')
    vals=r.get('route_keys')
    check(isinstance(vals,list) and vals==sorted(set(vals)) and vals and all(isinstance(x,str) and x.endswith('.html') for x in vals),'invalid exact route keys')
    check(r.get('route_count')==len(vals) and sha(r.get('manifest_sha256'),64) and sha(r.get('reviewer_receipt_sha256'),64),'incomplete gate source/evidence digests')
    return set(vals)
def hero_proof(h,c):
    keys=proof_scope(h,c)
    check(h.get('policy')=='FC-HERO-PRESERVATION-v1' and h.get('result')=='PASS','mandatory approved hero preservation gate failed or missing')
    check(sha(h.get('approved_baseline_sha256'),64) and sha(h.get('candidate_native_sha256'),64),'missing hero source/native visual comparison digests')
    check(h.get('viewport_rows')==len(keys)*3,'missing complete desktop/mobile approved hero comparisons')
    check(h.get('geometry_unauthorized')==0 and h.get('focal_clipping_unresolved')==0 and h.get('reviewer')=='visual_art','hero gate unresolved or wrong independent reviewer')
    check(h.get('first_paint_unresolved')==0 and sha(h.get('cold_native_sha256'),64) and h.get('first_paint_reviewer')=='visual_core','unresolved hero initial text flash or missing independent cold-load review')
    return keys
def story_proof(s,c):
    keys=proof_scope(s,c)
    check(s.get('policy')=='FC-READING-RHYTHM-v1' and s.get('result')=='PASS','mandatory foreground reading rhythm gate failed or missing')
    check(sha(s.get('native_event_census_sha256'),64) and s.get('reviewer')=='reading_rhythm_gate','missing independent narrative event proof')
    check(s.get('unresolved_cadence_deficits')==0 and s.get('unreviewed_paragraphs')==0 and s.get('unreviewed_expanded_readings')==0,'unresolved reading rhythm or incomplete narrative census')
    return keys
def likeness_proof(l,c):
    check(isinstance(l,dict) and l.get('policy')=='FC-LIKENESS-v1' and l.get('result')=='PASS','mandatory independent likeness gate failed/missing')
    check(l.get('candidate_commit')==c['commit'] and l.get('candidate_tree')==c['tree'],'stale exact likeness evidence')
    check(l.get('reviewer')=='likeness_gate' and l.get('unresolved_likeness')==0 and sha(l.get('manifest_sha256'),64) and sha(l.get('reviewer_receipt_sha256'),64),'missing actual identity comparison evidence')
    ap=l.get('artwork_paths');check(isinstance(ap,list) and ap==sorted(set(ap)) and l.get('artwork_count')==len(ap),'incomplete unique artwork scope')
    return set(ap)
def special_gate_scope(r,c,paths=None):
    if r.get('scope_kind')=='guard-only':
        check(r.get('route_count')==0,'guard-only must explicitly have zero changed public pages')
        if paths is not None:check(paths and paths<=GUARD_ONLY,'guard-only release contains changed site/content path')
        return True
    h=hero_proof(r.get('hero_preservation'),c);s=story_proof(r.get('story_coverage'),c);a=likeness_proof(r.get('likeness'),c)
    check(h==s and r.get('route_count')==len(h),'hero and reading gates scope mismatch')
    if paths is not None:
        affected=affected_routes(paths,r['deployed_baseline'],c['commit'])
        actual_art={p for p in paths if p.startswith('assets/') and p.lower().endswith(('.png','.jpg','.jpeg','.webp','.avif','.gif','.svg'))}
        check(a==actual_art,'unreviewed new/modified art paths')
        check(affected<=h and h<=current_routes(c['commit']),'unreviewed affected public routes')
    return True
def make(report_path,out):
    raw=report_path.read_bytes();r=json.loads(raw)
    check(r.get('policy')==POLICY and r.get('mode')=='prepublish' and r.get('result')=='PASS' and r.get('may_publish_exact_candidate') is True,'no actual prepublish PASS; fixture/audit cannot authorize')
    c=r['candidate'];check(all(sha(c.get(k),40) for k in ['commit','tree','parent']),'invalid exact candidate')
    special_gate_scope(r,c)
    rs=r['gate_receipts'];check([z['gate'] for z in rs]==GATES and [z['owner'] for z in rs]==OWNERS and all(z['verdict']=='PASS' and sha(z['receipt_sha256'],64) for z in rs),'missing or wrong ordered independent gate receipt')
    check(sha(r.get('deployed_baseline'),40) and sha(r.get('cumulative_diff_sha256'),64),'missing cumulative public baseline evidence')
    check(sha(r['expected_search_index_sha256'],64) and sha(r['manifest_sha256'],64) and r['route_count']>=0,'search/manifest proof missing')
    p={'policy':POLICY,'candidate':c,'deployed_baseline':r['deployed_baseline'],'cumulative_diff_sha256':r['cumulative_diff_sha256'],'manifest_sha256':r['manifest_sha256'],'report_sha256':hashlib.sha256(raw).hexdigest(),'expected_search_index_sha256':r['expected_search_index_sha256'],'route_count':r['route_count'],'scope_kind':r.get('scope_kind','public-content'),'hero_preservation':r.get('hero_preservation'),'story_coverage':r.get('story_coverage'),'likeness':r.get('likeness'),'gates':[{k:z[k] for k in ['gate','owner','verdict','receipt_sha256']} for z in rs]}
    out.write_text(json.dumps(p,indent=2,sort_keys=True)+'\n');return p
def validate(p,head=None,index=None):
    check(p.get('policy')==POLICY,'no current release permit');c=p['candidate'];check(all(sha(c.get(k),40) for k in ['commit','tree','parent']),'invalid permit candidate')
    special_gate_scope(p,c)
    rs=p['gates'];check([z.get('gate') for z in rs]==GATES and [z.get('owner') for z in rs]==OWNERS and all(z.get('verdict')=='PASS' and sha(z.get('receipt_sha256'),64) for z in rs),'gate chain incomplete')
    check(sha(p.get('manifest_sha256'),64) and sha(p.get('report_sha256'),64) and sha(p.get('expected_search_index_sha256'),64) and p.get('route_count',-1)>=0,'missing proof digests')
    head=head or git('rev-parse','HEAD');check(git('rev-list','--parents','-n1',head).split()==[head,c['commit']],'HEAD must have the exact reviewed candidate as its sole parent');actual_parent=c['commit']
    check(git('rev-parse',actual_parent+'^{tree}')==c['tree'],'reviewed candidate tree mismatch')
    check(git('rev-list','--parents','-n1',actual_parent).split()==[actual_parent,c['parent']],'reviewed candidate must have exact single baseline parent')
    baseline=p.get('deployed_baseline');check(sha(baseline,40) and sha(p.get('cumulative_diff_sha256'),64),'last public baseline scope missing')
    check(git('merge-base',baseline,c['parent'])==baseline,'deployed baseline not ancestor of lease')
    paths=sorted(git('diff','--name-only',baseline,actual_parent).splitlines())
    check(hashlib.sha256(('\n'.join(paths)+'\n').encode()).hexdigest()==p['cumulative_diff_sha256'],'unreviewed accumulated public-to-candidate paths')
    special_gate_scope(p,c,set(paths))
    files=git('diff','--name-only',actual_parent,head).splitlines();check(files==[PERMIT],'unreviewed paths changed after approval: '+', '.join(files))
    if index:
        check(hashlib.sha256(index.read_bytes()).hexdigest()==p['expected_search_index_sha256'],'generated public search index differs from reviewed exact build')
    return True
def main():
    ap=argparse.ArgumentParser(description=__doc__);s=ap.add_subparsers(dest='cmd',required=True)
    v=s.add_parser('validate');v.add_argument('--permit',default=PERMIT,type=Path);v.add_argument('--head');v.add_argument('--index',type=Path);v.add_argument('--prebuild',action='store_true');v.add_argument('--live-actions',action='store_true')
    a=ap.parse_args()
    try:
        check(a.prebuild or a.index is not None,'final deployment requires reviewed rebuilt search index')
        p=json.loads(a.permit.read_text()); check(a.live_actions,'actual Actions deployment baseline verification is required'); from deployed_baseline import resolve; live=resolve(); check(live['deployed_sha']==p.get('deployed_baseline'),'permit public baseline differs from last actual successful deployment'); validate(p,a.head,a.index)
        print('RELEASE PERMIT PASS');return 0
    except Exception as e:print('RELEASE BLOCKED: '+str(e),file=sys.stderr);return 1
if __name__=='__main__':sys.exit(main())
