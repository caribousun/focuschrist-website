import copy,unittest
from release_permit import home_alignment_proof,HOME_ALIGNMENT_VIEWPORTS,OPENING_RESIZE_SEQUENCE
H='a'*64;C={'commit':'b'*40,'tree':'c'*40};K={'index.html','answers/faith.html','search.html'}
def state(w,h,cta=True):
    x={'viewport':[w,h],'capture_kind':'actual_native','opening_continue':cta,'cold_screenshot_sha256':H,'settled_screenshot_sha256':H,'text_flash':False,'late_layout_shift':False,'cold_copy_sha256':H,'settled_copy_sha256':H}
    g={'cta_top':h-65,'cta_bottom':h-21,'cta_left':w/2-75.6953125,'cta_right':w/2+75.6953125,'usable_top':0,'usable_bottom':h,'usable_left':0,'usable_right':w,'visible':True} if cta else None
    return dict(x,cold=copy.deepcopy(g),settled=copy.deepcopy(g))
def row(k,cta=True):
    return dict(route=k,source_blob_sha256=H,opening_continue=cta,cold_states=[state(w,h,cta) for w,h in HOME_ALIGNMENT_VIEWPORTS],resize_states=[state(w,h) for w,h in OPENING_RESIZE_SEQUENCE] if cta else [])
def good():
    inventory=dict(result='PASS',reviewer='visual_answers',native_events_sha256=H,reviewer_receipt_sha256=H,routes=[dict(route=k,source_blob_sha256=H,unreviewed_controls=0,unreviewed_sections=0,unresolved_misalignment=0,control_count=0 if k=='search.html' else 1,controls=[] if k=='search.html' else [dict(identity='opening',role='opening',capture_kind='actual_native',evidence_sha256=H,whole_reachable=True,target_verified=True,alignment_pass=True)]) for k in sorted(K)])
    return dict(policy='FC-HOME-CONTINUE-ALIGNMENT-v1',result='PASS',candidate_commit=C['commit'],candidate_tree=C['tree'],reviewer='visual_answers',native_evidence_sha256=H,reviewer_receipt_sha256=H,reference=row('index.html'),routes=[row('index.html'),row('answers/faith.html'),row('search.html',False)],continue_control_inventory=inventory)
class HomeTests(unittest.TestCase):
    def test_pass(self):self.assertTrue(home_alignment_proof(good(),C,K))
    def reject(self,fn):
        a=good();fn(a)
        with self.assertRaises(ValueError):home_alignment_proof(a,C,K)
    def test_top_different(self):
        def f(a):
            for phase in ('cold','settled'):a['routes'][1]['cold_states'][0][phase].update(cta_top=550,cta_bottom=594)
        self.reject(f)
    def test_horizontal_different(self):
        def f(a):
            for phase in ('cold','settled'):a['routes'][1]['cold_states'][0][phase].update(cta_left=95,cta_right=245)
        self.reject(f)
    def test_missing_inventory(self):self.reject(lambda a:a.pop('continue_control_inventory'))
    def test_unreviewed_section(self):self.reject(lambda a:a['continue_control_inventory']['routes'][0].update(unreviewed_sections=1))
    def test_body_control_misaligned(self):self.reject(lambda a:a['continue_control_inventory']['routes'][0]['controls'][0].update(alignment_pass=False))
    def test_missing_home(self):self.reject(lambda a:a.pop('reference'))
    def test_reference_stale(self):self.reject(lambda a:a.update(candidate_commit='f'*40))
    def test_incomplete_desktop(self):self.reject(lambda a:a['routes'][1]['cold_states'].pop())
    def test_flash(self):self.reject(lambda a:a['routes'][1]['cold_states'][0].update(text_flash=True))
    def test_bad_no_cta(self):self.reject(lambda a:a['routes'][2]['cold_states'][0].update(opening_continue=True))
    def test_altered_home_reference(self):
        def f(a):
            for row in [a['reference'],*a['routes'][:2]]:
                for phase in ('cold','settled'):row['cold_states'][0][phase].update(cta_top=500,cta_bottom=544)
        self.reject(f)
    def test_portrait_below_fold_not_allowed(self):
        def f(a):
            for row in [a['reference'],*a['routes'][:2]]:
                x=row['cold_states'][0];x.update(reachable_whole=True,continue_clicked=True,reachable_screenshot_sha256=H)
                for phase in ('cold','settled'):x[phase].update(cta_top=628,cta_bottom=672)
        self.reject(f)
    def test_clip(self):
        def f(a):
            for phase in ('cold','settled'):a['reference']['cold_states'][0][phase].update(cta_bottom=619)
        self.reject(f)
    def test_below_fold_reachable(self):
        a=good()
        for row in [a['reference'],*a['routes'][:2]]:
            x=row['cold_states'][10];h=x['viewport'][1]
            for phase in ('cold','settled'):x[phase].update(cta_top=h+8,cta_bottom=h+52)
            x.update(reachable_whole=True,continue_clicked=True,reachable_screenshot_sha256=H)
        self.assertTrue(home_alignment_proof(a,C,K))
if __name__=='__main__':unittest.main(verbosity=2)
