import copy,unittest
from release_permit import opening_usable_viewport_proof,OPENING_SHORT_VIEWPORTS,OPENING_RESIZE_SEQUENCE
H='a'*64; C={'commit':'b'*40,'tree':'c'*40}; K={'history/emma-hale-smith.html','art-gallery.html'}
def state(w,h):
    y=dict(usable_top=0,usable_bottom=h,usable_left=0,usable_right=w,cta_top=h-56,cta_bottom=h-12,cta_left=100,cta_right=w-100,visible=True)
    return dict(viewport=[w,h],capture_kind='actual_native',cold_screenshot_sha256=H,settled_screenshot_sha256=H,text_flash=False,late_layout_shift=False,cold=copy.deepcopy(y),settled=copy.deepcopy(y),cold_copy_sha256=H,settled_copy_sha256=H)
def good():
    return dict(policy='FC-OPENING-VIEWPORT-v1',result='PASS',candidate_commit=C['commit'],candidate_tree=C['tree'],reviewer='visual_answers',native_evidence_sha256=H,reviewer_receipt_sha256=H,routes=[dict(route='history/emma-hale-smith.html',source_blob_sha256=H,opening_continue=True,cold_states=[state(w,h) for w,h in OPENING_SHORT_VIEWPORTS],resize_states=[state(w,h) for w,h in OPENING_RESIZE_SEQUENCE]),dict(route='art-gallery.html',source_blob_sha256=H,opening_continue=False,cold_states=[dict(viewport=[w,h],opening_continue=False,capture_kind='actual_native',cold_screenshot_sha256=H,settled_screenshot_sha256=H) for w,h in OPENING_SHORT_VIEWPORTS])])
class Tests(unittest.TestCase):
    def test_pass(self):self.assertTrue(opening_usable_viewport_proof(good(),C,K))
    def reject(self,modify):
        p=good();modify(p)
        with self.assertRaises(ValueError):opening_usable_viewport_proof(p,C,K)
    def test_clip(self):self.reject(lambda p:p['routes'][0]['cold_states'][6]['settled'].update(cta_bottom=783))
    def test_near_edge(self):self.reject(lambda p:p['routes'][0]['cold_states'][5]['settled'].update(cta_bottom=730))
    def test_initial_clip(self):self.reject(lambda p:p['routes'][0]['cold_states'][6]['cold'].update(cta_bottom=790))
    def test_flash(self):self.reject(lambda p:p['routes'][0]['cold_states'][2].update(text_flash=True))
    def test_copy_replaced(self):self.reject(lambda p:p['routes'][0]['cold_states'][2].update(settled_copy_sha256='b'*64))
    def test_missing_width(self):self.reject(lambda p:p['routes'][0]['cold_states'].pop())
    def test_missing_resize(self):self.reject(lambda p:p['routes'][0]['resize_states'].pop())
    def test_hidden(self):self.reject(lambda p:p['routes'][0]['cold_states'][0]['cold'].update(visible=False))
    def test_forged_viewport(self):self.reject(lambda p:p['routes'][0]['cold_states'][0]['settled'].update(usable_bottom=1000))
    def test_missing_route(self):self.reject(lambda p:p['routes'].pop())
    def test_missing_screenshot(self):self.reject(lambda p:p['routes'][0]['cold_states'][0].update(cold_screenshot_sha256=''))
    def test_late_move(self):self.reject(lambda p:p['routes'][0]['resize_states'][1].update(late_layout_shift=True))
    def test_wrong_candidate(self):self.reject(lambda p:p.update(candidate_commit='d'*40))
    def test_no_cta_disposition_wrong(self):self.reject(lambda p:p['routes'][1]['cold_states'][0].update(opening_continue=True))
    def test_actual_rect_movement(self):self.reject(lambda p:p['routes'][0]['cold_states'][0]['cold'].update(cta_top=540,cta_bottom=584))
    def test_source_binding(self):
        from unittest.mock import patch
        with patch('release_permit.subprocess.check_output',return_value=b'invalid candidate blob'):
            with self.assertRaises(ValueError):opening_usable_viewport_proof(good(),C,K,True)
    def test_horizontal_clip(self):self.reject(lambda p:p['routes'][0]['cold_states'][2]['cold'].update(cta_right=415))
if __name__=='__main__':unittest.main(verbosity=2)
