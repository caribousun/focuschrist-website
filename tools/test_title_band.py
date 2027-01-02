import copy,unittest
from release_permit import opening_title_band_proof,TITLE_BAND_VIEWPORTS,TITLE_EDGE_VIEWPORTS,OPENING_RESIZE_SEQUENCE,TITLE_EDGE_RESIZE_SEQUENCE
H='a'*64;C={'commit':'b'*40,'tree':'c'*40};K={'history/emma-relief-society.html','search.html'}
def state(w,h,opening=True):
 x={'viewport':[w,h],'capture_kind':'actual_native','device_pixel_ratio':2.13,'entire_opening_visual_reviewed':True,'cold_screenshot_sha256':H,'settled_screenshot_sha256':H,'text_flash':False,'late_layout_shift':False,'disposition':'standard' if opening else 'utility_no_opening'}
 if not opening:return dict(x,cold=None,settled=None)
 y=h-65 if w<=h else max(h+20,400);band=[0,200,w,y+44-200];v={'band_rect':band,'title_rect':[16,220,w-32,60],'cover_layer_index':1,'surface_layers':[{'rect':[16,200,w-32,y+44-200],'background':'none','color':'rgba(0, 0, 0, 0)','before':'none','after':'none'},{'rect':band,'background':'none','color':'rgb(20, 47, 58)','before':'none','after':'none'}],'surface_kind':'solid','approved_standard_surface_match':True,'title_text_clear':True,'no_body_scene_bleed':True,'hero_title_font_frame_unchanged':True,'cta_rect':[w/2-75.6953125,y,151.390625,44],'intro_available_px':y-280,'cta_text_gap_px':12,'intro_source_present':True,'intro_visible':True,'intro_role':'compact','visible_intro_sha256':H,'shortest_approved_intro_height_px':20,'intro_fit_probe_sha256':H}
 return dict(x,cold=copy.deepcopy(v),settled=copy.deepcopy(v))
def row(route,opening):return {'route':route,'source_blob_sha256':H,'opening_continue':opening,'approved_intro_sha256s':[H],'cold_states':[state(*v,opening) for v in TITLE_BAND_VIEWPORTS],'resize_states':[state(*v,opening) for v in OPENING_RESIZE_SEQUENCE],'edge_resize_states':[state(*v,opening) for v in TITLE_EDGE_RESIZE_SEQUENCE]}
def good():return {'policy':'FC-OPENING-TITLE-BAND-v1','result':'PASS','candidate_commit':C['commit'],'candidate_tree':C['tree'],'reviewer':'visual_answers','visual_reviewer':'visual_art','native_evidence_sha256':H,'reviewer_receipt_sha256':H,'visual_reviewer_receipt_sha256':H,'routes':[row('history/emma-relief-society.html',True),row('search.html',False)]}
class TitleBandTests(unittest.TestCase):
 def test_pass(self):self.assertTrue(opening_title_band_proof(good(),C,K))
 def reject(self,fn):
  p=good();fn(p)
  with self.assertRaises(ValueError):opening_title_band_proof(p,C,K)
 def test_inherited_scenic_parent(self):self.reject(lambda p:p['routes'][0]['cold_states'][0]['cold']['surface_layers'][1].update(background='linear-gradient(#123,#345),url(/assets/scene.webp)'))
 def test_transparent_cover_does_not_hide_scene(self):self.reject(lambda p:p['routes'][0]['cold_states'][0]['cold']['surface_layers'][1].update(color='rgba(20, 47, 58, 0.5)'))
 def test_missing_compact_despite_room(self):
  def f(p):
   for q in ('cold','settled'):p['routes'][0]['cold_states'][0][q].update(intro_visible=False,intro_available_px=65,shortest_approved_intro_height_px=20,omission_reason='physical_no_room',original_intro_retained_in_source=True,visible_intro_sha256=None)
  self.reject(f)
 def test_physical_no_room_allowed(self):
  p=good()
  for q in ('cold','settled'):p['routes'][0]['cold_states'][0][q].update(intro_visible=False,intro_available_px=10,shortest_approved_intro_height_px=20,omission_reason='physical_no_room',original_intro_retained_in_source=True,visible_intro_sha256=None)
  self.assertTrue(opening_title_band_proof(p,C,K))
 def test_missing_near_threshold(self):self.reject(lambda p:p['routes'][0]['cold_states'].pop())
 def test_wrong_dpr(self):self.reject(lambda p:p['routes'][0]['cold_states'][-1].update(device_pixel_ratio=1))
 def test_edge_toolbar_missing(self):self.reject(lambda p:p['routes'][0]['edge_resize_states'].pop())
 def test_cta_clip_at_433(self):
  def f(p):
   for x in p['routes'][0]['cold_states']:
    if x['viewport']==[433,813]:x['cold']['cta_rect'][1]+=40
  self.reject(f)
 def test_short_copy_disappears(self):self.reject(lambda p:p['routes'][0]['cold_states'][0]['settled'].update(visible_intro_sha256='d'*64))
 def test_entire_opening_not_reviewed(self):self.reject(lambda p:p['routes'][0]['cold_states'][0].update(entire_opening_visual_reviewed=False))
 def test_title_band_not_full_width(self):self.reject(lambda p:p['routes'][0]['cold_states'][0]['cold']['band_rect'].__setitem__(2,200))
 def test_specialty_needs_exact_approval(self):self.reject(lambda p:p['routes'][0]['cold_states'][0].update(disposition='approved_specialty'))
 def test_body_scene_bleed(self):self.reject(lambda p:p['routes'][0]['cold_states'][0]['cold'].update(no_body_scene_bleed=False))
 def test_invalid_utility(self):self.reject(lambda p:p['routes'][1]['cold_states'][0].update(disposition='standard'))
 def test_wrong_candidate(self):self.reject(lambda p:p.update(candidate_commit='f'*40))
if __name__=='__main__':unittest.main()
