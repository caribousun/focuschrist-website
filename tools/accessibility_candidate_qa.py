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
        for route in ("/answers/faith.html","/pioneers.html","/timelines/life-of-christ-journey-map.html","/come-follow-me.html"):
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
                    h=d.find_element(By.CSS_SELECTOR,".welcome h2")
                    row["new_style"]=styles(".welcome h2")
                    assert h.text=="What would you like to understand?"
                    d.execute_script("arguments[0].scrollIntoView({block:'center'});arguments[0].focus()",d.find_element(By.ID,"clearBtn"))
                    d.find_element(By.ID,"clearBtn").send_keys(Keys.ENTER)
                    row["reset_heading"]=d.find_element(By.CSS_SELECTOR,".welcome h2").text
                    assert row["reset_heading"]=="What would you like to understand?"
                elif "journey-map" in route:
                    row["new_style"]=[styles(".card .stop-title"),styles(".card .stop-description"),styles(".panel .map-reading-heading")]
                    row["stops"]=len(d.find_elements(By.CSS_SELECTOR,"button.card .stop-title"))
                    assert row["stops"]>=30
                    assert len(d.find_elements(By.CSS_SELECTOR,"button.card h3"))==0
                    assert d.find_element(By.CSS_SELECTOR,".map-reading-heading").text=="How to read this map"
                    btn=d.find_element(By.CSS_SELECTOR,'[data-filter="ministry"]')
                    d.execute_script("arguments[0].scrollIntoView({block:'center'});arguments[0].focus()",btn)
                    btn.send_keys(Keys.SPACE)
                    row["filter_pressed"]=btn.get_attribute("aria-pressed")
                    row["selected_story"]=d.find_element(By.ID,"dTitle").get_attribute("textContent")
                    assert row["filter_pressed"]=="true"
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
            except Exception as e: row["pass"]=False;row["error"]=str(e)
            print(json.dumps(row,ensure_ascii=False),flush=True);rows.append(row)
    if browser=="firefox":
        # Temporary additive test extension, with access limited to the public FocusChrist origin.
        manifest={"manifest_version":2,"name":"Browser zoom QA","version":"1.0","permissions":["https://focuschrist.com/*"],"background":{"scripts":["bg.js"]},"browser_specific_settings":{"gecko":{"id":"focuschrist-readonly-zoom@example.invalid"}}}
        extension=os.path.join(tempfile.gettempdir(),"fc-zoom.xpi")
        with zipfile.ZipFile(extension,"w") as z:
            z.writestr("manifest.json",json.dumps(manifest))
            z.writestr("bg.js","browser.tabs.onUpdated.addListener(async(id, c, tab)=>{if(tab.url&&tab.url.startsWith('https://focuschrist.com/')&&c.status==='complete'){await browser.tabs.setZoom(id,2); console.log('Zoom set',await browser.tabs.getZoom(id));}});")
        d.install_addon(extension,temporary=True)
        d.set_window_size(1366,900)
        for route in ("/","/answers/faith.html","/atonement.html","/ask.html","/come-follow-me.html","/pioneers.html","/timelines/life-of-christ-journey-map.html","/answers/grief-and-faith.html"):
            row={"zoom_route":route}
            try:
                go("https://focuschrist.com",route)
                WebDriverWait(d,15).until(lambda w:metrics()["width"]<800)
                row["metrics"]=metrics()
                row["native_zoom_confirmed"]=row["metrics"]["width"]<=700
                row["no_horizontal_overflow"]=row["metrics"]["scroll"]<=row["metrics"]["width"]+1
                row["pass"]=row["native_zoom_confirmed"] and row["no_horizontal_overflow"]
            except Exception as e:row["pass"]=False;row["error"]=str(e)
            print(json.dumps(row),flush=True);rows.append(row)
finally:
    with open("candidate-"+browser+".json","w") as f:json.dump(rows,f,indent=2)
    d.quit();server.shutdown()
if not all(r["pass"] for r in rows): raise SystemExit("Review recorded failed checks")
