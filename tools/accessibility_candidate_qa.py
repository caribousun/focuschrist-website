import json, os, time, zipfile, tempfile, http.server, threading, functools
from selenium import webdriver
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
browser=os.environ["BROWSER"]
opts=webdriver.SafariOptions() if browser=="safari" else webdriver.FirefoxOptions()
if browser=="firefox": opts.add_argument("-headless")
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
local=f"http://127.0.0.1:{server.server_port}"
d=webdriver.Safari(options=opts) if browser=="safari" else webdriver.Firefox(options=opts)
d.set_page_load_timeout(40)
rows=[]
def wait_ready():
    WebDriverWait(d,25).until(lambda w:w.execute_script("return document.readyState")== "complete")
    d.execute_async_script("const done=arguments[0];document.fonts.ready.then(done)")
def metrics():
    return d.execute_script("return {width:innerWidth,scroll:document.documentElement.scrollWidth,dpr:devicePixelRatio}")
def styles(selector):
    return d.execute_script("const e=document.querySelector(arguments[0]); if(!e)return null;const s=getComputedStyle(e);return {fontSize:s.fontSize,fontFamily:s.fontFamily,color:s.color,lineHeight:s.lineHeight,fontWeight:s.fontWeight,marginTop:s.marginTop,marginBottom:s.marginBottom,height:e.getBoundingClientRect().height}",selector)
def go(base,route):
    d.get(base+route);wait_ready()
def modal():
    return d.execute_script("return [...document.querySelectorAll('dialog,[role=dialog]')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>({text:e.innerText.slice(0,350),links:[...e.querySelectorAll('a[href]')].map(a=>({href:a.href,visible:!!a.getClientRects().length})),rect:e.getBoundingClientRect().toJSON()}))")
print("BROWSER",d.capabilities.get("browserName"),d.capabilities.get("browserVersion"),flush=True)
try:
    for width in (1366,390):
        d.set_window_size(width,900)
        for route in ("/pioneers.html",):
            row={"route":route,"requested_width":width}
            try:
                go("https://focuschrist.com",route)
                if "pioneers" in route: row["old_style"]=styles(".welcome h3")
                elif "journey-map" in route: row["old_style"]=[styles(".card h3"),styles(".card p"),styles(".panel h4")]
                go(local,route)
                row["metrics"]=metrics()
                if "faith" in route:
                    a=d.find_elements(By.CSS_SELECTOR,"a.fc-skip-link")
                    row["skip_count"]=len(a)
                    assert len(a)==1
                    d.execute_script("arguments[0].focus()",a[0]); a[0].send_keys(Keys.ENTER)
                    row["skip_focus"]=d.execute_script("return document.activeElement.id")
                    assert row["skip_focus"]=="main-content"
                elif "pioneers" in route:
                    h=d.find_element(By.CSS_SELECTOR,".welcome h3")
                    row["new_style"]=styles(".welcome h3")
                    assert row["old_style"]==row["new_style"]
                    row["heading_relationship"]=d.execute_script("return {welcome:document.querySelector(\".welcome h3\").textContent.trim(),tag:document.getElementById(\"pioneer-ask-heading\").tagName,region:document.getElementById(\"ask-pioneers\").getAttribute(\"aria-labelledby\"),hiddenStyle:getComputedStyle(document.getElementById(\"pioneer-ask-heading\")).clip}")
                    assert row["heading_relationship"]["welcome"]=="What would you like to understand?", row["heading_relationship"]
                    assert row["heading_relationship"]["tag"].lower()=="h2", row["heading_relationship"]
                    assert row["heading_relationship"]["region"]=="pioneer-ask-heading", row["heading_relationship"]
                    d.execute_script("arguments[0].scrollIntoView({block:'center'});arguments[0].focus()",d.find_element(By.ID,"clearBtn"))
                    d.find_element(By.ID,"clearBtn").send_keys(Keys.ENTER)
                    WebDriverWait(d,10).until(lambda w:w.execute_script("return !!document.querySelector(\".welcome h3\")"))
                    row["reset_heading"]=d.execute_script("return document.querySelector(\".welcome h3\").textContent.trim()")
                    assert row["reset_heading"]=="What would you like to understand?",row["reset_heading"]
                elif "journey-map" in route:
                    row["new_style"]=[styles(".card .stop-title"),styles(".card .stop-description"),styles(".panel .map-reading-heading")]
                    assert row["old_style"]==row["new_style"]
                    row["stops"]=len(d.find_elements(By.CSS_SELECTOR,"button.card .stop-title"))
                    assert row["stops"]>=30
                    assert len(d.find_elements(By.CSS_SELECTOR,"button.card h3"))==0
                    assert d.find_element(By.CSS_SELECTOR,".map-reading-heading").text=="How to read this map"
                    disclosure=d.find_element(By.CSS_SELECTOR,"details.timeline-filter-disclosure")
                    if not disclosure.get_attribute("open"):
                        summary=disclosure.find_element(By.TAG_NAME,"summary")
                        d.execute_script("arguments[0].scrollIntoView({block:'center'}); arguments[0].focus()",summary)
                        summary.send_keys(Keys.ENTER)
                        WebDriverWait(d,8).until(lambda w: disclosure.get_attribute("open"))
                    btn=d.find_element(By.CSS_SELECTOR,'[data-filter="ministry"]')
                    d.execute_script("arguments[0].scrollIntoView({block:'center'});arguments[0].focus()",btn)
                    btn.send_keys(Keys.SPACE)
                    row["filter_pressed"]=btn.get_attribute("aria-pressed")
                    row["selected_story"]=d.find_element(By.ID,"dTitle").get_attribute("textContent")
                    assert row["filter_pressed"]=="true"
                    assert row["selected_story"]=="Baptized by John"
                else:
                    matches=[a for a in d.find_elements(By.CSS_SELECTOR,"a,button") if "Luke 1:37" in a.text and a.is_displayed()]
                    a=matches[0]
                    d.execute_script("arguments[0].scrollIntoView({block:'center'});arguments[0].focus()",a)
                    a.send_keys(Keys.ENTER)
                    WebDriverWait(d,20).until(lambda w:any("For with God" in x["text"] for x in modal()))
                    row["scripture"]=modal()
                    assert any(link["visible"] and "luke/1?lang=eng&id=p37#p37" in link["href"] for x in row["scripture"] for link in x["links"])
                    d.switch_to.active_element.send_keys(Keys.ESCAPE)
                    row["focus_restored"]=d.execute_script("return document.activeElement===arguments[0]",a)
                    assert row["focus_restored"]
                row["pass"]=True
            except Exception as e: row["pass"]=False;row["error"]=repr(e);import traceback;row["traceback"]=traceback.format_exc()
            print(json.dumps(row,ensure_ascii=False),flush=True);rows.append(row)

finally:
    with open("candidate-"+browser+".json","w") as f:json.dump(rows,f,indent=2)
    d.quit();server.shutdown()
if not all(r["pass"] for r in rows): raise SystemExit("Review recorded failed checks")
