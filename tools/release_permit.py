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
def make(report_path,out):
    raw=report_path.read_bytes();r=json.loads(raw)
    check(r.get('policy')==POLICY and r.get('mode')=='prepublish' and r.get('result')=='PASS' and r.get('may_publish_exact_candidate') is True,'no actual prepublish PASS; fixture/audit cannot authorize')
    c=r['candidate'];check(all(sha(c.get(k),40) for k in ['commit','tree','parent']),'invalid exact candidate')
    rs=r['gate_receipts'];check([z['gate'] for z in rs]==GATES and [z['owner'] for z in rs]==OWNERS and all(z['verdict']=='PASS' and sha(z['receipt_sha256'],64) for z in rs),'missing or wrong ordered independent gate receipt')
    check(sha(r['expected_search_index_sha256'],64) and sha(r['manifest_sha256'],64) and r['route_count']>0,'search/manifest proof missing')
    p={'policy':POLICY,'candidate':c,'manifest_sha256':r['manifest_sha256'],'report_sha256':hashlib.sha256(raw).hexdigest(),'expected_search_index_sha256':r['expected_search_index_sha256'],'route_count':r['route_count'],'gates':[{k:z[k] for k in ['gate','owner','verdict','receipt_sha256']} for z in rs]}
    out.write_text(json.dumps(p,indent=2,sort_keys=True)+'\n');return p
def validate(p,head=None,index=None):
    check(p.get('policy')==POLICY,'no current release permit');c=p['candidate'];check(all(sha(c.get(k),40) for k in ['commit','tree','parent']),'invalid permit candidate')
    rs=p['gates'];check([z.get('gate') for z in rs]==GATES and [z.get('owner') for z in rs]==OWNERS and all(z.get('verdict')=='PASS' and sha(z.get('receipt_sha256'),64) for z in rs),'gate chain incomplete')
    check(sha(p.get('manifest_sha256'),64) and sha(p.get('report_sha256'),64) and sha(p.get('expected_search_index_sha256'),64) and p.get('route_count',0)>0,'missing proof digests')
    head=head or git('rev-parse','HEAD');check(git('rev-list','--parents','-n1',head).split()==[head,c['commit']],'HEAD must have the exact reviewed candidate as its sole parent');actual_parent=c['commit']
    check(git('rev-parse',actual_parent+'^{tree}')==c['tree'],'reviewed candidate tree mismatch')
    check(git('rev-list','--parents','-n1',actual_parent).split()==[actual_parent,c['parent']],'reviewed candidate must have exact single baseline parent')
    files=git('diff','--name-only',actual_parent,head).splitlines();check(files==[PERMIT],'unreviewed paths changed after approval: '+', '.join(files))
    if index:
        check(hashlib.sha256(index.read_bytes()).hexdigest()==p['expected_search_index_sha256'],'generated public search index differs from reviewed exact build')
    return True
def main():
    ap=argparse.ArgumentParser(description=__doc__);s=ap.add_subparsers(dest='cmd',required=True)
    v=s.add_parser('validate');v.add_argument('--permit',default=PERMIT,type=Path);v.add_argument('--head');v.add_argument('--index',type=Path);v.add_argument('--prebuild',action='store_true')
    a=ap.parse_args()
    try:
        check(a.prebuild or a.index is not None,'final deployment requires reviewed rebuilt search index')
        validate(json.loads(a.permit.read_text()),a.head,a.index)
        print('RELEASE PERMIT PASS');return 0
    except Exception as e:print('RELEASE BLOCKED: '+str(e),file=sys.stderr);return 1
if __name__=='__main__':sys.exit(main())
