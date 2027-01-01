import json, os, time, http.server, threading
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.common.keys import Keys
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
local=f"http://127.0.0.1:{server.server_port}"
options=webdriver.ChromeOptions();options.add_argument("--headless=new");options.add_argument("--no-sandbox");options.add_argument("--disable-dev-shm-usage");driver=webdriver.Chrome(options=options);driver.set_page_load_timeout(40)
os.makedirs("refresh-receipt",exist_ok=True);rows=[]
def ready(): 
    WebDriverWait(driver,25).until(lambda d:d.execute_script("return document.readyState")=="complete")
    driver.execute_async_script("const done=arguments[0];document.fonts.ready.then(done)")
def metrics():
    return driver.execute_script("return {w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}")
def shot(name,selector=None):
    if selector:
        driver.execute_script("const el=document.querySelector(arguments[0]); if(el)el.scrollIntoView({block:'start'});",selector)
        time.sleep(1.3)
    driver.save_screenshot("refresh-receipt/"+name+".png")
def read_modal():
    return driver.execute_script("return [...document.querySelectorAll('dialog,[role=dialog]')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>({text:e.innerText.slice(0,250),links:[...e.querySelectorAll('a[href]')].map(a=>a.href)}))")
try:
    for w in (1366,390):
        driver.set_window_size(w,900)
        for path,short,nav,target,stage in [("/answers/settle-this-in-your-hearts.html","settle",".fc-refresh-settle-nav","#the-invitation","#new-testament")]:
            row={"page":short,"requested_width":w}
            try:
                driver.get("https://focuschrist.com"+path);ready();time.sleep(.5)
                row["old"]=metrics()
                driver.get(local+path);ready();time.sleep(1)
                row["candidate"]=metrics()
                row["nav_cards"]=len(driver.find_elements(By.CSS_SELECTOR,nav+" .fc-refresh-nav-image"))
                row["nav_current"]=driver.execute_script("return [...document.querySelectorAll(arguments[0]+' .fc-refresh-nav-image')].map(a=>({title:a.innerText,href:a.getAttribute('href'),w:a.getBoundingClientRect().width,h:a.getBoundingClientRect().height}))",nav)
                row["hero"]=driver.execute_script("const e=document.querySelector('.fc-visual-hero');const i=e.querySelector('img');return {loaded:i?i.complete:!!getComputedStyle(e).backgroundImage,naturalWidth:i?i.naturalWidth:1,bg:getComputedStyle(e).backgroundImage,rect:e.getBoundingClientRect().toJSON()}")
                shot(f"{short}-{w}-hero")
                shot(f"{short}-{w}-navigation","#fc-opening-retained" if short=="emma" else nav)
                shot(f"{short}-{w}-start",target)
                shot(f"{short}-{w}-stage",stage)
                sections=driver.execute_script("return [...document.querySelectorAll(\"main>section[id]\")].filter(x=>x.getBoundingClientRect().height>300).map(x=>x.id)")
                for index,sid in enumerate(sections[:2]):
                    shot(f"{short}-{w}-section-{index:02d}","#"+sid)
                row["section_ids"]=sections
                first=driver.find_element(By.CSS_SELECTOR,nav+" .fc-refresh-nav-image")
                href=first.get_attribute("href")
                driver.execute_script("arguments[0].scrollIntoView({block:\"center\"})",first)
                first.click()
                row["nav_hash_correct"]=driver.execute_script("return location.hash")==href[href.index("#"):]
                if short=="emma":
                    a=driver.find_element(By.CSS_SELECTOR,"#emma-beginnings figure a")
                else:
                    a=driver.find_element(By.CSS_SELECTOR,"#settle-03-help-my-belief figcaption a.fc-inline-scripture")
                driver.execute_script("arguments[0].scrollIntoView({block:\"center\"})",a)
                a.click()
                WebDriverWait(driver,12).until(lambda w:len(modal())>0) if False else time.sleep(2)
                row["dialog_open"]=len(read_modal())>0
                if row["dialog_open"]:
                    driver.switch_to.active_element.send_keys(Keys.ESCAPE)
                    row["dialog_closed"]=len(read_modal())==0
                    row["focus_return"]=driver.execute_script("return document.activeElement===arguments[0]",a)
                if short=="emma":
                    row["pairs"]=driver.execute_script("return [...document.querySelectorAll('.fc-emma-reading-pair')].map(e=>({display:getComputedStyle(e).display,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}))")
                    row["begin"]=driver.execute_script("return document.querySelector('#heading-emma-beginnings').textContent")
                else:
                    row["recording_at_top"]=driver.execute_script("return document.querySelector('#the-invitation #devotional-recording')!==null")
                    audio=driver.execute_script("const a=document.querySelector('#devotional-recording audio'); return {source:a.querySelector('source').src,preload:a.preload}")
                    row["recording_source"]=audio
                    driver.execute_script("const a=document.querySelector('#devotional-recording audio');a.preload='metadata';a.load()")
                    try:
                        WebDriverWait(driver,15).until(lambda w:w.execute_script("const a=document.querySelector('#devotional-recording audio');return Number.isFinite(a.duration)&&a.duration>0||!!a.error"))
                    except Exception: pass
                    row["recording_metadata"]=driver.execute_script("const a=document.querySelector('#devotional-recording audio');return {duration:Number.isFinite(a.duration)?a.duration:null,error:a.error?a.error.code:null,readyState:a.readyState}")
                    row["moments"]=driver.execute_script("return [...document.querySelectorAll('.fc-settle-moment>figure')].map(e=>({display:getComputedStyle(e).display,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}))")
                row["no_overflow"]=row["candidate"]["scroll"]<=row["candidate"]["w"]+1
                row["pass"]=row["no_overflow"] and row["nav_cards"]==6 and row["hero"]["naturalWidth"]>0 and row.get("nav_hash_correct") and row.get("dialog_open") and row.get("dialog_closed") and row.get("focus_return")
            except Exception as e:row["pass"]=False;row["error"]=repr(e);import traceback;row["traceback"]=traceback.format_exc()
            print(json.dumps(row,ensure_ascii=False),flush=True);rows.append(row)
finally:
    json.dump(rows,open("refresh-receipt/results.json","w"),indent=2);driver.quit();server.shutdown()
if not all(r["pass"] for r in rows):raise SystemExit("Inspection found failing checks")
