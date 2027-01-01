import os,json,time,http.server,threading,io,re,math,pathlib
from selenium import webdriver
from selenium.webdriver.support.ui import WebDriverWait
from PIL import Image,ImageDraw
paths=["answers/aaronic-priesthood-restoration.html","answers/death-of-a-child.html","answers/divorce-and-faith.html","answers/are-latter-day-saints-christian.html","answers/faith-in-jesus-christ-during-trials.html","answers/restored-church-of-jesus-christ.html","answers/what-is-eternal-marriage.html","answers/melchizedek-priesthood-restoration.html","answers/prayer-and-personal-revelation.html","answers/stand-forever.html","answers/why-families-are-important.html","answers/why-latter-day-saints-build-temples.html","art.html","ask.html","timelines/adams-1881-introduction.html","history/emma-hymns.html","history/emma-winter-crossing.html","history/emma-relief-society.html","history/emma-last-testimony.html","jesus-christ/restoration-and-today.html","book-of-mormon-evidences.html","come-follow-me-2026-12-07.html","be-still-and-know.html","spiritual-whirlwinds.html","answers.html","missionary.html","watch.html"]
lane=int(os.environ["LANE"])
paths=paths[(lane-1)*9:lane*9]
public="https://focuschrist.com"
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();candidate=f"http://127.0.0.1:{server.server_port}"
out=pathlib.Path(f"visual-polish-{lane}");out.mkdir(exist_ok=True)
opts=webdriver.ChromeOptions();opts.add_argument("--headless=new");opts.add_argument("--no-sandbox");opts.add_argument("--disable-dev-shm-usage")
d=webdriver.Chrome(options=opts);d.set_page_load_timeout(40)
rows=[]
def ready():
    WebDriverWait(d,25).until(lambda w:w.execute_script("return document.readyState")=="complete")
    d.execute_async_script("const done=arguments[0];document.fonts.ready.then(done)");time.sleep(.3)
def target_for(path):
    if path.startswith("answers/"):return "nav.fc-study-nav"
    if path=="art.html":return ".fc-gallery-entry[aria-label='Related studies']"
    if path in ("ask.html","answers.html","missionary.html","watch.html"):return "p.fc-resource-next"
    if path.startswith("history/emma-"):return ".fc-life-opening"
    if path=="timelines/adams-1881-introduction.html":return ".fc-adams-footer-links"
    if path=="jesus-christ/restoration-and-today.html":return "#first-vision .jj-card"
    if path=="book-of-mormon-evidences.html":return "#source-library"
    if path.startswith("come-follow-me-"):return "#weekly-reader .vx-manuscript .wr-kicker"
    return "figure.fc-study-visual figcaption .fc-study-visual-sources"
def inspect(path):
    sel=target_for(path)
    d.execute_script("let e=document.querySelector(arguments[0]);if(e)e.scrollIntoView({block:'center',behavior:'instant'})",sel)
    time.sleep(.55)
    g=d.execute_script("""const p=arguments[0],sel=arguments[1],e=document.querySelector(sel);
    const style=n=>{if(!n)return null;let s=getComputedStyle(n),r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,display:s.display,cols:s.gridTemplateColumns,bg:s.backgroundImage,color:s.color,padding:s.padding,radius:s.borderRadius,marginTop:s.marginTop,gap:s.gap,minHeight:s.minHeight,ratio:s.aspectRatio};};
    const base={found:!!e,w:innerWidth,scroll:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,main:style(e)};
    if(p.startsWith('answers/')){base.links=[...e.querySelectorAll(':scope>a')].map(a=>({label:a.innerText,href:a.getAttribute('href'),...style(a)})); let extra=document.querySelector('#christ-food-pantry figure figcaption>p:not([class])>a.fc-inline-scripture,#christ-homecoming-celebration figure figcaption>p:not([class])>a.fc-inline-scripture');base.inline=style(extra);}
    if(p==='art.html'){let prev=document.querySelector('main.fc-art-curation');base.previousGap=e&&prev?e.getBoundingClientRect().top-prev.getBoundingClientRect().bottom:null;}
    if(['ask.html','answers.html','missionary.html','watch.html'].includes(p))base.button=style(e&&e.querySelector('a'));
    if(p.startsWith('history/')){base.heading=style(e&&e.querySelector('h1'));base.primary=style(e&&e.querySelector('.fc-actions>a.fc-button--primary'));}
    if(p.includes('adams-')){let a=e&&e.querySelectorAll('a');base.linkGap=a&&a.length===2?a[1].getBoundingClientRect().left-a[0].getBoundingClientRect().right:null;}
    if(p.includes('restoration-and-today')){let im=e&&e.querySelector('img');base.image=style(im);base.intrinsic=im?[im.naturalWidth,im.naturalHeight]:[];}
    if(p==='book-of-mormon-evidences.html')base.grid=style(document.querySelector('.bom-source-grid'));
    if(p.startsWith('come-follow-me-'))base.linkColors=[...document.querySelectorAll('#weekly-reader .vx-manuscript .wr-kicker>a.cfm-inline-scripture')].map(a=>style(a).color);
    if(p==='be-still-and-know.html'||p==='spiritual-whirlwinds.html'){let a=[...document.querySelectorAll('figure.fc-study-visual>figcaption .fc-study-visual-sources>a')];base.sourceCount=a.length;base.sourceSamples=a.slice(0,4).map(x=>({href:x.getAttribute('href'),...style(x)}))}
    return base;""",path,sel)
    im=Image.open(io.BytesIO(d.get_screenshot_as_png())).convert("RGB")
    return g,im
def evaluate(path,w,old,new):
    if not new.get("found") or new["scroll"]>new["w"]+1:return False
    compact=["aaronic-priesthood-restoration","death-of-a-child","divorce-and-faith","are-latter-day-saints-christian","faith-in-jesus-christ-during-trials"]
    desktop=["restored-church-of-jesus-christ","what-is-eternal-marriage","melchizedek-priesthood-restoration","prayer-and-personal-revelation","stand-forever","why-families-are-important","why-latter-day-saints-build-temples"]
    if path.startswith("answers/"):
        slug=path.split("/")[-1].replace(".html","")
        if w<700 and slug in compact+desktop:
            if len(new["main"]["cols"].split())!=2 or not all(x["h"]>=43.8 for x in new["links"]):return False
        if slug in desktop and w>700 and new["main"]["display"]!="flex":return False
        for a in new["links"]:
            if slug in compact+desktop and a["href"]=="#continue-study" and "rgb(255, 240, 186)" not in a["bg"]:return False
        if slug in ("are-latter-day-saints-christian","faith-in-jesus-christ-during-trials") and (not new.get("inline") or new["inline"]["display"]!="inline"):return False
    if path=="art.html":return float(new["main"]["marginTop"].replace("px",""))>=19
    if path in ("ask.html","answers.html","missionary.html","watch.html"):return new.get("button") is not None and "999" in new["button"]["radius"]
    if "adams-" in path:return new["main"]["display"]=="flex" and new["main"]["gap"]=="8px 16px"
    if path.startswith("history/"):return new["heading"] is not None and new["primary"] is not None and "rgb(255, 240, 196)" in new["primary"]["bg"]
    if path=="jesus-christ/restoration-and-today.html":
        i=new["image"];return i is not None and i["h"]>0 and abs(i["w"]/i["h"]-800/267)<.1
    if path=="book-of-mormon-evidences.html" and w<620:return new["grid"] and len(new["grid"]["cols"].split())==1
    if path.startswith("come-follow-me-"):return len(new["linkColors"])>=2 and all(c=="rgb(97, 72, 34)" for c in new["linkColors"])
    if path in ("be-still-and-know.html","spiritual-whirlwinds.html"):return new["sourceCount"]>0 and all("999" in s["radius"] and s["h"]>=43.8 for s in new["sourceSamples"])
    return True
try:
    for path in paths:
        for w,h in [(1366,900),(390,844)]:
            row={"path":path,"width":w}
            try:
                d.execute_cdp_cmd("Emulation.setDeviceMetricsOverride",{"width":w,"height":h,"deviceScaleFactor":1,"mobile":False})
                d.get(public+"/"+path);ready();old,im1=inspect(path)
                inlineSel="#christ-food-pantry figcaption>p:not([class])>a.fc-inline-scripture,#christ-homecoming-celebration figcaption>p:not([class])>a.fc-inline-scripture"
                inline1=None
                if old.get("inline"):
                    d.execute_script("document.querySelector(arguments[0]).scrollIntoView({block:'center'})",inlineSel);time.sleep(.6);inline1=Image.open(io.BytesIO(d.get_screenshot_as_png())).convert("RGB")
                d.get(candidate+"/"+path);ready();new,im2=inspect(path)
                if inline1 and new.get("inline"):
                    d.execute_script("document.querySelector(arguments[0]).scrollIntoView({block:'center'})",inlineSel);time.sleep(.6); inline2=Image.open(io.BytesIO(d.get_screenshot_as_png())).convert("RGB"); inline1.thumbnail((700,600));inline2.thumbnail((700,600));sht=Image.new("RGB",(inline1.width+inline2.width+12,max(inline1.height,inline2.height)),(18,31,38));sht.paste(inline1,(0,0));sht.paste(inline2,(inline1.width+12,0));sht.save(out/(re.sub(r'[^A-Za-z0-9_-]','_',path)+f"-inline-{w}.jpg"),quality=85)
                row.update({"old":old,"new":new,"pass":evaluate(path,w,old,new)})
                if w>700:im1.thumbnail((700,600));im2.thumbnail((700,600))
                sheet=Image.new("RGB",(im1.width+im2.width+14,max(im1.height,im2.height)+28),(18,31,38));dr=ImageDraw.Draw(sheet);dr.text((6,5),"LIVE BEFORE",fill=(255,230,170));dr.text((im1.width+20,5),"CANDIDATE",fill=(255,230,170));sheet.paste(im1,(0,25));sheet.paste(im2,(im1.width+14,25));sheet.save(out/(re.sub(r'[^A-Za-z0-9_-]','_',path)+f"-{w}.jpg"),quality=85)
            except Exception as e:row["pass"]=False;row["error"]=repr(e)
            print("CASE",json.dumps(row,ensure_ascii=False),flush=True);rows.append(row);(out/"results.json").write_text(json.dumps(rows,indent=2))
finally:d.quit();server.shutdown()
if not all(r["pass"] for r in rows):raise SystemExit("Review exact failed observations.")
