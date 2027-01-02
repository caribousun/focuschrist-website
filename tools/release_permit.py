#!/usr/bin/env python3
"""Create a screened minimal permit from a real PASS report; or validate deploy checkout.
Detailed reviewer receipts, user messages and screenshots stay private in Brain/board.
This is an evidence control, not a claim of cryptographic reviewer authentication.
The prepublish script must be run against verified original receipts. GitHub workflow
rejects missing/stale permits and any additional change after exact candidate review.
"""
import argparse,hashlib,json,math,re,subprocess,sys
from pathlib import Path

POLICY='FC-GATES-20261231-v1'
GATES=['G0','G1','G2','G3','G4','G5','G6','G7','G8']
OWNERS=['visual_core','visual_doctrine','visual_art','visual_answers','visual_history','visual_doctrine','visual_doctrine','visual_core','visual_core']
PERMIT='docs/release-gate-permit.json'

def sha(s,n):return isinstance(s,str) and bool(re.fullmatch(r'[0-9a-f]{'+str(n)+r'}',s))
def check(ok,err):
    if not ok:raise ValueError(err)
def git(*args):return subprocess.check_output(['git',*args],text=True).strip()
GUARD_ONLY={'tools/release_permit.py','tools/hero_preservation.py','tools/story_coverage.py','tools/likeness_evidence.py','tools/test_home_alignment.py','tools/test_title_band.py'}
# These two generated Worker source files are not browser route dependencies.
# They remain in the cumulative Pages diff/permit. Only a separately deployed,
# unchanged Worker carry-forward may narrow browser route impact.
WORKER_ONLY={'groq-proxy/src/church-source-index-review.json','groq-proxy/src/church-source-index.js'}
WORKER_TRIGGER={'scripture-library.js','tools/build_church_source_index.py','tools/live_ai_response_matrix.js','tools/live_ai_capacity_contract.js','tools/live_ai_capacity_contract.test.js','tools/conversation_followup_live_qa.mjs','tools/pioneer_disclosure_live_qa.js','.github/workflows/deploy-worker.yml'}
def worker_trigger(path):
    return path in WORKER_TRIGGER or path.startswith(('groq-proxy/','scripture-data/'))
def browser_worker_references(commit):
    patterns=['-e','groq-proxy/']
    for path in sorted(WORKER_ONLY):
        patterns.extend(['-e',path,'-e',Path(path).name])
    q=subprocess.run(['git','grep','-I','-l','-F',*patterns,commit,'--','*.html','*.js','*.mjs','*.css','*.ts','*.json'],text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    check(q.returncode in (0,1),'cannot verify Worker/browser dependency isolation')
    paths={x.split(':',1)[1] for x in q.stdout.splitlines() if ':' in x}
    return {p for p in paths if not p.startswith(('groq-proxy/','tools/','docs/','.github/'))}
def worker_carryforward(receipt,c,paths,live_worker):
    inherited=paths & WORKER_ONLY
    if receipt is None:return set()  # ordinary broad scope still applies
    check(inherited and isinstance(receipt,dict),'unexpected Worker carry-forward proof')
    check(set(receipt)=={'deployed_sha','run_id','run_attempt','completed_at','blobs'},'invalid Worker proof schema')
    check(sha(receipt['deployed_sha'],40) and type(receipt['run_id']) is int and receipt['run_id']>0 and type(receipt['run_attempt']) is int and receipt['run_attempt']>0 and isinstance(receipt['completed_at'],str),'invalid Worker deployment identity')
    check(isinstance(receipt['blobs'],dict) and set(receipt['blobs'])==inherited and all(sha(v,40) for v in receipt['blobs'].values()),'Worker carry-forward must name exact inherited blobs')
    check(isinstance(live_worker,dict) and all(live_worker.get(k)==receipt[k] for k in ('deployed_sha','run_id','run_attempt','completed_at')),'last actual successful Worker deployment differs from carry-forward proof')
    deployed=receipt['deployed_sha']
    check(git('merge-base',deployed,c['parent'])==deployed,'deployed Worker is not ancestor of release lease')
    delta=set(git('diff','--name-only',c['parent'],c['commit']).splitlines())
    check(not any(worker_trigger(p) for p in delta),'candidate changes Worker deployment input; carry-forward unavailable')
    for path,blob in receipt['blobs'].items():
        check(all(git('rev-parse',s+':'+path)==blob for s in (deployed,c['parent'],c['commit'])),'Worker blob mismatch: '+path)
    check(not browser_worker_references(c['commit']) and not browser_worker_references(c['parent']),'Worker source has public browser references')
    return inherited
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
def affected_routes(paths,baseline,commit,worker_exempt=None):
    check(not worker_exempt or worker_exempt<=WORKER_ONLY,'unrecognized Worker-only path exemption')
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
        if path in GUARD_ONLY or path in (worker_exempt or set()) or path.startswith(('docs/','tools/','.github/')):continue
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
# Owner-required usable-viewport check. Static approved frame parity alone
# cannot certify first paint or a fully visible Continue control.
OPENING_SHORT_VIEWPORTS=((320,620),(320,780),(360,680),(360,780),(390,700),(390,733),(390,780),(414,780),(430,780),(390,844))
OPENING_RESIZE_SEQUENCE=((390,844),(390,780),(390,733),(390,700),(390,844))
# Wyatt's mandatory Home-coordinate rule. Reference must be measured on
# the exact candidate Home, not inferred from CSS or a previous screenshot.
HOME_ALIGNMENT_VIEWPORTS=OPENING_SHORT_VIEWPORTS+((650,360),(736,360),(844,390),(915,360),(1366,900),(1920,1080))
HOME_ALIGNMENT_TOLERANCE=0.5
def home_alignment_proof(proof,c,keys,verify_git=False):
    check(isinstance(proof,dict) and proof.get('policy')=='FC-HOME-CONTINUE-ALIGNMENT-v1' and proof.get('result')=='PASS','mandatory Home Continue alignment proof missing/failed')
    check(proof.get('candidate_commit')==c['commit'] and proof.get('candidate_tree')==c['tree'],'stale Home alignment candidate')
    check(proof.get('reviewer')=='visual_answers' and sha(proof.get('native_evidence_sha256'),64) and sha(proof.get('reviewer_receipt_sha256'),64),'missing independent Home alignment evidence')
    ref=proof.get('reference');check(isinstance(ref,dict) and ref.get('route')=='index.html' and ref.get('opening_continue') is True,'Home itself must supply actual Continue reference')
    def bind(row):
        check(sha(row.get('source_blob_sha256'),64),'no exact alignment source hash')
        if verify_git:check(hashlib.sha256(subprocess.check_output(['git','show',c['commit']+':'+row['route']])).hexdigest()==row['source_blob_sha256'],'alignment source hash differs from exact candidate: '+row['route'])
    required=HOME_ALIGNMENT_VIEWPORTS
    def finite(x):return type(x) in (int,float) and math.isfinite(x)
    def verify_states(row,field,seq,required_order=False):
        vals=row.get(field);check(isinstance(vals,list) and len(vals)==len(seq),'incomplete Home alignment state census: '+row['route'])
        pairs=[tuple(x.get('viewport',[])) for x in vals];check(pairs==list(seq) if required_order else sorted(pairs)==sorted(seq),'wrong Home alignment viewport sequence: '+row['route'])
        for x in vals:
            check(x.get('capture_kind')=='actual_native' and sha(x.get('cold_screenshot_sha256'),64) and sha(x.get('settled_screenshot_sha256'),64),'missing actual Home alignment screenshots')
            check(x.get('text_flash') is False and x.get('late_layout_shift') is False and x.get('opening_continue') is row['opening_continue'],'missing/changed CTA or initial movement')
            if row['opening_continue'] is False:
                check(x.get('cold') is None and x.get('settled') is None,'no-CTA disposition contradicts actual rectangle')
                continue
            for phase in ('cold','settled'):
                r=x.get(phase);check(isinstance(r,dict) and all(finite(r.get(k)) for k in ('cta_top','cta_bottom','cta_left','cta_right','usable_top','usable_bottom','usable_left','usable_right')),'invalid measured Home alignment geometry')
                vw,vh=x['viewport']
                check(0<=r['usable_top']<r['usable_bottom']<=vh+1 and 0<=r['usable_left']<r['usable_right']<=vw+1,'invalid measured alignment visualViewport bounds')
                check(r.get('visible') is True and r['cta_right']>r['cta_left'] and r['cta_bottom']>r['cta_top'],'hidden or invalid Continue')
                check(r['cta_left']>=r['usable_left'] and r['cta_right']<=r['usable_right'],'horizontal Continue clipping')
                within=r['cta_top']>=r['usable_top'] and r['usable_bottom']-r['cta_bottom']>=8
                below=r['cta_top']>=r['usable_bottom']
                short_landscape=vw>vh and vh<=500
                check(within or (short_landscape and below and x.get('reachable_whole') is True and x.get('continue_clicked') is True and sha(x.get('reachable_screenshot_sha256'),64)),'Continue clipped or not actually reachable')
            check(all(abs(x['cold'][k]-x['settled'][k])<=HOME_ALIGNMENT_TOLERANCE for k in ('cta_top','cta_bottom','cta_left','cta_right')),'Continue moved between initial and settled paint')
            check(sha(x.get('cold_copy_sha256'),64) and x['cold_copy_sha256']==x.get('settled_copy_sha256'),'opening copy moved or disappeared')
        return vals
    # Every authored or dynamically installed Continue control needs a named
    # native disposition, including section/reader/detail controls, not just the
    # opening class selector. In-flow navigation stays in its semantic section;
    # only opening/section-entry controls align to the Home viewport reference.
    inventory=proof.get('continue_control_inventory')
    check(isinstance(inventory,dict) and inventory.get('reviewer')=='visual_answers' and inventory.get('result')=='PASS','missing independently reviewed all-Continue census')
    check(sha(inventory.get('native_events_sha256'),64) and sha(inventory.get('reviewer_receipt_sha256'),64),'missing native controls census evidence')
    ir=inventory.get('routes')
    check(isinstance(ir,list) and len(ir)==len(keys) and {r.get('route') for r in ir}==keys,'missing Continue control audit route')
    for route in ir:
        bind(route)
        check(route.get('unreviewed_controls')==0 and route.get('unreviewed_sections')==0 and route.get('unresolved_misalignment')==0,'unreviewed or failed Continue section control')
        controls=route.get('controls')
        check(isinstance(controls,list) and route.get('control_count')==len(controls),'incomplete exact Continue control inventory')
        identities=set()
        for entry in controls:
            check(isinstance(entry,dict) and isinstance(entry.get('identity'),str) and entry['identity'] and entry['identity'] not in identities,'duplicate or missing Continue control identity')
            identities.add(entry['identity'])
            check(entry.get('role') in ('opening','section-entry','in-content-navigation','reader-navigation','artwork-navigation'),'missing actual Continue semantic role')
            check(entry.get('capture_kind')=='actual_native' and sha(entry.get('evidence_sha256'),64) and entry.get('whole_reachable') is True and entry.get('target_verified') is True,'unverified Continue control geometry/action')
            check(entry.get('alignment_pass') is True,'misaligned Continue control')
    bind(ref);home=verify_states(ref,'cold_states',required);resize=verify_states(ref,'resize_states',OPENING_RESIZE_SEQUENCE,True)
    for state in home+resize:
        vw,vh=state['viewport']
        for phase in ('cold','settled'):
            r=state[phase];cx=(r['cta_left']+r['cta_right'])/2
            check(abs(cx-(r['usable_left']+r['usable_right'])/2)<=HOME_ALIGNMENT_TOLERANCE and abs(r['cta_right']-r['cta_left']-151.390625)<=HOME_ALIGNMENT_TOLERANCE and abs(r['cta_bottom']-r['cta_top']-44)<=HOME_ALIGNMENT_TOLERANCE,'Home reference pill changed center or dimensions')
            if not(vw>vh and vh<=500):
                check(abs(r['usable_bottom']-r['cta_bottom']-21)<=HOME_ALIGNMENT_TOLERANCE,'Home normal reference vertical coordinate changed')
    rows=proof.get('routes');check(isinstance(rows,list) and len(rows)==len(keys) and {x.get('route') for x in rows}==keys,'missing exact Home alignment route coverage')
    def match(rows,base,ordered=False):
        if not ordered:rows=sorted(rows,key=lambda x:tuple(x['viewport']));base=sorted(base,key=lambda x:tuple(x['viewport']))
        for x,y in zip(rows,base):
            for phase in ('cold','settled'):
                a,b=x[phase],y[phase]
                ac=(a['cta_left']+a['cta_right'])/2;bc=(b['cta_left']+b['cta_right'])/2
                check(abs(ac-bc)<=HOME_ALIGNMENT_TOLERANCE and abs((a['cta_right']-a['cta_left'])-(b['cta_right']-b['cta_left']))<=HOME_ALIGNMENT_TOLERANCE and abs(a['cta_top']-b['cta_top'])<=HOME_ALIGNMENT_TOLERANCE and abs(a['cta_bottom']-b['cta_bottom'])<=HOME_ALIGNMENT_TOLERANCE,'opening Continue position differs from actual Home reference: '+str(x['viewport']))
    for row in rows:
        check(type(row.get('opening_continue')) is bool,'missing observed Continue disposition');bind(row)
        states=verify_states(row,'cold_states',required)
        if row['opening_continue']:
            match(states,home);match(verify_states(row,'resize_states',OPENING_RESIZE_SEQUENCE,True),resize,True)
        else:
            check(row.get('resize_states') in (None,[]),'unexpected no-CTA resize data')
    return True
def opening_usable_viewport_proof(proof,c,keys,verify_git=False):
    check(isinstance(proof,dict) and proof.get('policy')=='FC-OPENING-VIEWPORT-v1' and proof.get('result')=='PASS','missing mandatory usable-viewport CTA/first paint evidence')
    check(proof.get('candidate_commit')==c['commit'] and proof.get('candidate_tree')==c['tree'],'stale opening viewport proof')
    check(proof.get('reviewer')=='visual_answers' and sha(proof.get('native_evidence_sha256'),64) and sha(proof.get('reviewer_receipt_sha256'),64),'missing independently reviewed actual opening evidence')
    rows=proof.get('routes')
    check(isinstance(rows,list) and len(rows)==len(keys) and {r.get('route') for r in rows}==keys,'missing opening route coverage')
    def finite(x):return type(x) in (float,int) and math.isfinite(x)
    def check_state(x,key):
        check(isinstance(x,dict) and x.get('capture_kind')=='actual_native' and sha(x.get('cold_screenshot_sha256'),64) and sha(x.get('settled_screenshot_sha256'),64),key+': missing native first/settled screenshot')
        check(x.get('text_flash') is False and x.get('late_layout_shift') is False,key+': opening text flash or late movement')
        for phase in ('cold','settled'):
            y=x.get(phase);check(isinstance(y,dict) and all(finite(y.get(k)) for k in ('usable_top','usable_bottom','cta_top','cta_bottom','usable_left','usable_right','cta_left','cta_right')),key+': invalid measured CTA geometry')
            vw,vh=x['viewport'];check(0<=y['usable_top']<y['usable_bottom']<=vh+1 and 0<=y['usable_left']<y['usable_right']<=vw+1,key+': invalid visualViewport bounds')
            check(y['cta_left']>=y['usable_left'] and y['cta_right']<=y['usable_right'] and y['cta_right']>y['cta_left'],key+': horizontal CTA clipping')
            check(y.get('visible') is True and y['cta_top']>=y['usable_top'] and y['cta_bottom']>y['cta_top'] and y['usable_bottom']-y['cta_bottom']>=8,key+': CTA clipped or safe-area clearance below 8 CSS pixels')
        check(all(abs(x['cold'][k]-x['settled'][k])<=1 for k in ('cta_top','cta_bottom','cta_left','cta_right')),key+': measured late CTA position shift')
        check(x.get('cold_copy_sha256')==x.get('settled_copy_sha256') and sha(x.get('cold_copy_sha256'),64),key+': visible opening text changed after paint')
    for row in rows:
        key=row['route'];check(sha(row.get('source_blob_sha256'),64),key+': no exact source hash')
        if verify_git:check(hashlib.sha256(subprocess.check_output(['git','show',c['commit']+':'+key])).hexdigest()==row['source_blob_sha256'],key+': native source hash differs from exact candidate')
        states=row.get('cold_states');resize=row.get('resize_states')
        check(isinstance(states,list) and len(states)==len(OPENING_SHORT_VIEWPORTS) and sorted(tuple(x.get('viewport',[])) for x in states)==sorted(OPENING_SHORT_VIEWPORTS),key+': incomplete short portrait proof')
        if row.get('opening_continue') is False:
            check(all(x.get('capture_kind')=='actual_native' and x.get('opening_continue') is False and sha(x.get('cold_screenshot_sha256'),64) and sha(x.get('settled_screenshot_sha256'),64) for x in states),key+': missing independently observed no-opening-CTA evidence')
            continue
        check(row.get('opening_continue') is True,key+': missing CTA disposition')
        for x in states:check_state(x,key)
        check(isinstance(resize,list) and [tuple(x.get('viewport',[])) for x in resize]==list(OPENING_RESIZE_SEQUENCE),key+': missing toolbar resize/return proof')
        for x in resize:check_state(x,key)
    return True
# Existing H1/H2 extension, explicitly owner-required after a scene behind
# the Emma title and a width-430 discontinuity escaped earlier geometry-only QA.
TITLE_EDGE_VIEWPORTS=((430,810),(430,812),(430,813),(432,813),(433,812),(433,813),(440,810))
TITLE_EDGE_RESIZE_SEQUENCE=((433,844),(433,813),(433,812),(433,810),(433,844))
TITLE_BAND_VIEWPORTS=HOME_ALIGNMENT_VIEWPORTS+TITLE_EDGE_VIEWPORTS

def opening_title_band_proof(proof,c,keys,verify_git=False):
    check(isinstance(proof,dict) and proof.get('policy')=='FC-OPENING-TITLE-BAND-v1' and proof.get('result')=='PASS','mandatory H1/H2 whole opening/title-band proof missing or failed')
    check(proof.get('candidate_commit')==c['commit'] and proof.get('candidate_tree')==c['tree'],'stale title-band candidate')
    check(proof.get('reviewer')=='visual_answers' and proof.get('visual_reviewer')=='visual_art' and all(sha(proof.get(k),64) for k in ('native_evidence_sha256','reviewer_receipt_sha256','visual_reviewer_receipt_sha256')),'missing independent full opening screenshot review')
    def finite(x):return type(x) in (int,float) and math.isfinite(x)
    def rect(x):return isinstance(x,list) and len(x)==4 and all(finite(v) for v in x) and x[2]>0 and x[3]>0
    def contains(a,b):return a[0]<=b[0]+1 and a[1]<=b[1]+1 and a[0]+a[2]>=b[0]+b[2]-1 and a[1]+a[3]>=b[1]+b[3]-1
    def opaque(color):
        # Current Chromium computed colors are rgb()/rgba(), or transparent.
        if not isinstance(color,str):return False
        if re.fullmatch(r'rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)',color):return True
        return bool(re.fullmatch(r'rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*1(?:\.0+)?\s*\)',color))
    def bind(row):
        check(sha(row.get('source_blob_sha256'),64),'title-band exact source digest missing')
        if verify_git:check(hashlib.sha256(subprocess.check_output(['git','show',c['commit']+':'+row['route']])).hexdigest()==row['source_blob_sha256'],'title-band source drift: '+row['route'])
    def states(row,field,seq):
        a=row.get(field);check(isinstance(a,list) and len(a)==len(seq),'incomplete full opening viewport census: '+row['route'])
        check([tuple(x.get('viewport',[])) for x in a]==list(seq) if 'resize' in field else sorted(tuple(x.get('viewport',[])) for x in a)==sorted(seq),'wrong whole opening near-threshold native sequence: '+row['route'])
        for x in a:
            vw,vh=x['viewport'];check(x.get('capture_kind')=='actual_native' and all(sha(x.get(k),64) for k in ('cold_screenshot_sha256','settled_screenshot_sha256')) and x.get('entire_opening_visual_reviewed') is True,'missing entire opening actual visual screenshot evidence')
            check(x.get('text_flash') is False and x.get('late_layout_shift') is False,'whole opening initial wording/layout changed')
            if (vw,vh) in TITLE_EDGE_VIEWPORTS or field=='edge_resize_states':check(finite(x.get('device_pixel_ratio')) and x['device_pixel_ratio']>=2,'missing actual high-DPR boundary/toolbar capture')
            if row.get('opening_continue') is False:
                check(x.get('disposition')=='utility_no_opening' and x.get('cold') is None and x.get('settled') is None,'unverified utility/no opening disposition');continue
            check(x.get('disposition') in ('standard','approved_specialty'),'missing title-band approved surface disposition')
            if x['disposition']=='approved_specialty':
                # Specialty hero exceptions are explicit, exact route source AND
                # approved visual treatment; no blanket permission for scenic title panels.
                check(sha(row.get('specialty_approval_receipt_sha256'),64) and sha(row.get('approved_title_surface_sha256'),64),'unapproved specialty title surface')
            for phase in ('cold','settled'):
                v=x.get(phase);check(isinstance(v,dict) and rect(v.get('band_rect')) and rect(v.get('title_rect')) and contains(v['band_rect'],v['title_rect']),'invalid/missing title-band/title geometry')
                band=v['band_rect'];check(abs(band[0])<=1 and abs(band[2]-vw)<=1,'title-band evidence does not span the actual viewport')
                cover=v.get('cover_layer_index');layers=v.get('surface_layers');check(isinstance(layers,list) and type(cover) is int and 0<=cover<len(layers),'no measured effective title surface coverage')
                check(all(isinstance(l,dict) and rect(l.get('rect')) and all(isinstance(l.get(k),str) for k in ('background','color','before','after')) for l in layers[:cover+1]),'invalid computed title-band surface stack')
                check(contains(layers[cover]['rect'],band) and (opaque(layers[cover]['color']) or (v.get('opaque_gradient_measured') is True and 'gradient(' in layers[cover]['background'].lower())),'title band does not have an approved opaque covering surface')
                if x['disposition']=='standard':
                    check(not any('url(' in l[k].lower() for l in layers[:cover+1] for k in ('background','before','after')),'unintended scenic image visible behind approved standard title band')
                    check(v.get('surface_kind') in ('solid','gradient') and v.get('approved_standard_surface_match') is True,'standard title surface not verified against approved visual standard')
                else:
                    check(v.get('surface_kind')=='specialty' and v.get('approved_surface_sha256')==row['approved_title_surface_sha256'],'specialty title surface differs from exact reviewed exception')
                check(v.get('title_text_clear') is True and v.get('no_body_scene_bleed') is True and v.get('hero_title_font_frame_unchanged') is True,'title/body scene bleed, clipped title, or unauthorized hero/title typography/frame change')
                check(rect(v.get('cta_rect')) and all(finite(v.get(k)) for k in ('intro_available_px','cta_text_gap_px')),'missing measured intro/CTA geometry')
                r=v['cta_rect'];check(abs(r[0]+r[2]/2-vw/2)<=.5 and abs(r[2]-151.390625)<=.5 and abs(r[3]-44)<=.5,'title-band Continue differs from approved Home coordinates/dimensions')
                if vw<=vh:check(abs(vh-(r[1]+r[3])-21)<=.5,'near-threshold viewport Continue clips or differs from Home')
                check(v['cta_text_gap_px']>=8,'visible intro/title crowded or overlaps Continue')
                check(type(v.get('intro_source_present')) is bool and type(v.get('intro_visible')) is bool,'missing authored intro presence/visibility census')
                if v['intro_source_present']:
                    check(finite(v.get('shortest_approved_intro_height_px')) and v['shortest_approved_intro_height_px']>0 and sha(v.get('intro_fit_probe_sha256'),64),'missing actual compact-copy fit measurement')
                    if v['intro_visible']:
                        check(v.get('intro_role') in ('compact','wide') and sha(v.get('visible_intro_sha256'),64) and v.get('visible_intro_sha256') in row.get('approved_intro_sha256s',[]),'unreviewed or missing exact authored visible intro')
                    else:
                        check(v['intro_available_px']<v['shortest_approved_intro_height_px']+8 and v.get('omission_reason')=='physical_no_room' and v.get('original_intro_retained_in_source') is True,'authored compact intro missing despite measured room')
                else:check(v['intro_visible'] is False and v.get('intro_role')=='no_authored_intro','invented or missing intro disposition')
            check(x['cold'].get('visible_intro_sha256')==x['settled'].get('visible_intro_sha256') and x['cold']['intro_visible']==x['settled']['intro_visible'],'intro disappeared or changed after first paint')
        return a
    rows=proof.get('routes');check(isinstance(rows,list) and len(rows)==len(keys) and {x.get('route') for x in rows}==keys,'missing exact affected title-band route coverage')
    for row in rows:
        bind(row);check(type(row.get('opening_continue')) is bool,'missing whole opening role');states(row,'cold_states',TITLE_BAND_VIEWPORTS)
        states(row,'resize_states',OPENING_RESIZE_SEQUENCE);states(row,'edge_resize_states',TITLE_EDGE_RESIZE_SEQUENCE)
    return True
def hero_proof(h,c,verify_git=False):
    keys=proof_scope(h,c)
    check(h.get('policy')=='FC-HERO-PRESERVATION-v1' and h.get('result')=='PASS','mandatory approved hero preservation gate failed or missing')
    check(sha(h.get('approved_baseline_sha256'),64) and sha(h.get('candidate_native_sha256'),64),'missing hero source/native visual comparison digests')
    check(h.get('viewport_rows')==len(keys)*3,'missing complete desktop/mobile approved hero comparisons')
    check(h.get('geometry_unauthorized')==0 and h.get('focal_clipping_unresolved')==0 and h.get('reviewer')=='visual_art','hero gate unresolved or wrong independent reviewer')
    check(h.get('first_paint_unresolved')==0 and sha(h.get('cold_native_sha256'),64) and h.get('first_paint_reviewer')=='visual_core','unresolved hero initial text flash or missing independent cold-load review')
    opening_usable_viewport_proof(h.get('usable_viewport_fit'),c,keys,verify_git)
    home_alignment_proof(h.get('home_alignment'),c,keys,verify_git)
    opening_title_band_proof(h.get('opening_title_band'),c,keys,verify_git)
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
def special_gate_scope(r,c,paths=None,live_worker=None):
    if r.get('scope_kind')=='guard-only':
        check(r.get('route_count')==0,'guard-only must explicitly have zero changed public pages')
        if paths is not None:check(paths and paths<=GUARD_ONLY,'guard-only release contains changed site/content path')
        return True
    h=hero_proof(r.get('hero_preservation'),c,paths is not None);s=story_proof(r.get('story_coverage'),c);a=likeness_proof(r.get('likeness'),c)
    check(h==s and r.get('route_count')==len(h),'hero and reading gates scope mismatch')
    if paths is not None:
        worker_exempt=worker_carryforward(r.get('worker_carryforward'),c,paths,live_worker)
        affected=affected_routes(paths,r['deployed_baseline'],c['commit'],worker_exempt)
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
    p={'policy':POLICY,'candidate':c,'deployed_baseline':r['deployed_baseline'],'cumulative_diff_sha256':r['cumulative_diff_sha256'],'manifest_sha256':r['manifest_sha256'],'report_sha256':hashlib.sha256(raw).hexdigest(),'expected_search_index_sha256':r['expected_search_index_sha256'],'route_count':r['route_count'],'scope_kind':r.get('scope_kind','public-content'),'hero_preservation':r.get('hero_preservation'),'story_coverage':r.get('story_coverage'),'likeness':r.get('likeness'),'worker_carryforward':r.get('worker_carryforward'),'gates':[{k:z[k] for k in ['gate','owner','verdict','receipt_sha256']} for z in rs]}
    out.write_text(json.dumps(p,indent=2,sort_keys=True)+'\n');return p
def validate(p,head=None,index=None,live_worker=None):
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
    special_gate_scope(p,c,set(paths),live_worker)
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
        p=json.loads(a.permit.read_text()); check(a.live_actions,'actual Actions deployment baseline verification is required'); from deployed_baseline import resolve,resolve_worker; live=resolve(); check(live['deployed_sha']==p.get('deployed_baseline'),'permit public baseline differs from last actual successful deployment'); worker=resolve_worker() if p.get('worker_carryforward') is not None else None; validate(p,a.head,a.index,worker)
        print('RELEASE PERMIT PASS');return 0
    except Exception as e:print('RELEASE BLOCKED: '+str(e),file=sys.stderr);return 1
if __name__=='__main__':sys.exit(main())
