import os, json, time, math, io, re, urllib.request, xml.etree.ElementTree as ET, pathlib
from PIL import Image, ImageDraw
from selenium import webdriver
from selenium.webdriver.support.ui import WebDriverWait
from urllib.parse import urlsplit
lane=int(os.environ["LANE"])
base="https://focuschrist.com"
root=ET.fromstring(urllib.request.urlopen(base+"/sitemap.xml",timeout=30).read())
paths=sorted({urlsplit(x.find('{*}loc').text).path for x in root if x.tag.endswith('}url')})
excluded={"/answers/faith.html","/answers/settle-this-in-your-hearts.html","/history/emma-hale-smith.html"}
answers=[p for p in paths if p.startswith("/answers/") and p not in excluded]
half=(len(answers)+1)//2
def assign(p):
    if p in excluded:return 0
    if p in answers[:half]:return 1
    if p in answers[half:] or p.startswith("/jesus-christ/") or p=="/atonement.html":return 2
    if p.startswith(("/history/","/timelines/")) or p in ["/church-history.html","/pioneers.html"]:return 3
    if p.startswith(("/art-study/","/joseph-smith-portrait")) or p in ["/art.html","/art-gallery.html","/joseph-smith-likeness.html"]:return 4
    return 5
parables=sorted(p for p in paths if p.startswith("/jesus-christ/parables/"))
major=sorted(p for p in paths if assign(p)==2 and p not in parables)
if lane==1: routes=parables[15:29]
elif lane==2: routes=major+parables[:15]
elif lane==3: routes=parables[29:43]
elif lane==4: routes=parables[43:56]
elif lane==5: routes=parables[56:69]
else: routes=["/answers/grief-and-faith.html","/book-of-mormon-evidences.html"]
out=pathlib.Path(f"visual-extra-{lane}");out.mkdir(exist_ok=True)
(out/"route-assignment.json").write_text(json.dumps({"lane":lane,"routes":routes,"all_routes":len(paths),"excluded_root":sorted(excluded)},indent=2))
print("ASSIGNMENT",lane,len(routes),json.dumps(routes),flush=True)
opts=webdriver.ChromeOptions();opts.add_argument("--headless=new");opts.add_argument("--no-sandbox");opts.add_argument("--disable-dev-shm-usage");opts.add_argument("--window-size=1366,900")
driver=webdriver.Chrome(options=opts);driver.set_page_load_timeout(35)
rows=[]
def get_geometry():
    return driver.execute_script("""
    const r=e=>e.getBoundingClientRect();
    const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&r(e).height>0;
    const heads=[...document.querySelectorAll('main h1,main h2,main h3,[role=main] h1,[role=main] h2,[role=main] h3')].filter(visible).map(e=>({id:e.id,txt:e.innerText.slice(0,100),y:Math.round(r(e).top+scrollY)}));
    const secs=[...document.querySelectorAll('main section[id],main>article[id],[role=main] section[id]')].filter(e=>visible(e)&&r(e).height>=180).map(e=>({id:e.id,y:Math.round(r(e).top+scrollY),h:Math.round(r(e).height),bg:getComputedStyle(e).backgroundImage.slice(0,240)}));
    const images=[...document.querySelectorAll('main img,[role=main] img')].filter(visible).map(e=>({src:e.currentSrc||e.src,y:Math.round(r(e).top+scrollY),w:Math.round(r(e).width),h:Math.round(r(e).height),nw:e.naturalWidth,nh:e.naturalHeight,fit:getComputedStyle(e).objectFit}));
    return {w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,heads,secs,images,title:document.title};
    """)
def compose(frames,slug,width):
    cellw=455 if width>700 else 265
    cols=3 if width>700 else 4
    rowsper=4
    for i in range(0,len(frames),cols*rowsper):
        chunk=frames[i:i+cols*rowsper]
        sz=[]
        for im,y in chunk:
            im.thumbnail((cellw,600))
            sz.append((im,y))
        cellh=max(im.height for im,y in sz)+25
        sheet=Image.new("RGB",(cols*(cellw+10),math.ceil(len(chunk)/cols)*(cellh+8)),(18,31,38))
        draw=ImageDraw.Draw(sheet)
        for n,(im,y) in enumerate(sz):
            x=(n%cols)*(cellw+10); yy=(n//cols)*(cellh+8)
            draw.text((x+3,yy+3),f"{slug[:45]} | y={y}",fill=(255,234,185))
            sheet.paste(im,(x,yy+22))
        sheet.save(out/f"{slug}-{width}-{i//(cols*rowsper)+1:02d}.jpg",quality=75,optimize=True)
try:
    for path in routes:
        slug=re.sub(r"[^a-zA-Z0-9_-]","_",path.strip("/") or "home").replace("_html","")[:100]
        for width,height in [(1366,900),(390,844)]:
            row={"path":path,"requested_width":width}
            try:
                driver.execute_cdp_cmd("Emulation.setDeviceMetricsOverride",{"width":width,"height":height,"deviceScaleFactor":1,"mobile":False})
                driver.get(base+path)
                WebDriverWait(driver,20).until(lambda d:d.execute_script("return document.readyState")=="complete")
                driver.execute_async_script("const done=arguments[0]; document.fonts.ready.then(done)")
                initial=get_geometry()
                row["geometry_initial"]=initial
                # Warm lazy images and verify final scroll coverage rather than trusting first height.
                at=0
                while at<driver.execute_script("return document.documentElement.scrollHeight"):
                    driver.execute_script("window.scrollTo({top:arguments[0],behavior:'instant'})",at)
                    time.sleep(.11)
                    at+=int(height*.9)
                driver.execute_script("window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})")
                time.sleep(.5)
                stable=get_geometry()
                row["geometry_pre_warmed"]=stable
                maxy=max(0,stable["height"]-height)
                # Full contiguous page frames for ordinary routes; exceptionally tall pages sample exact sections plus evenly spaced frames. Record every gap.
                step=int(height*.83); positions=list(range(0,maxy+1,step))
                if not positions or positions[-1]!=maxy:positions.append(maxy)
                original_count=len(positions)
                cap=160 if lane==6 else 96
                if len(positions)>cap:
                    section_positions=[max(0,min(maxy,s["y"]-75)) for s in initial["secs"]]
                    if len(section_positions)>64:section_positions=[section_positions[round(i*(len(section_positions)-1)/63)] for i in range(64)]
                    evenly=[round(i*maxy/31) for i in range(32)]
                    positions=sorted(set([0,maxy]+section_positions+evenly))
                frames=[]
                for y in positions:
                    driver.execute_script("window.scrollTo({top:arguments[0],behavior:'instant'})",y)
                    # Real viewport snapshot after paint; give lazy images a short chance to decode.
                    time.sleep(.30)
                    try:
                        WebDriverWait(driver,1.5,poll_frequency=.15).until(lambda d:d.execute_script("return [...document.images].filter(i=>{let r=i.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight}).every(i=>i.complete)"))
                    except Exception:pass
                    time.sleep(.12)
                    im=Image.open(io.BytesIO(driver.get_screenshot_as_png())).convert("RGB")
                    frames.append((im,int(driver.execute_script("return scrollY"))))
                compose(frames,slug,width)
                row["frames"]=len(frames);row["expected_contiguous_frames"]=original_count
                row["geometry_final"]=get_geometry()
                row["last_captured_y"]=max(y for _,y in frames)
                row["full_contiguous_capture"]=len(positions)==original_count and original_count<=cap and row["last_captured_y"]+height>=row["geometry_final"]["height"]-2
                row["actual_viewport"]=initial["w"];row["horizontal_overflow"]=initial["scroll"]>initial["w"]+1
                row["pass_capture"]=True
            except Exception as e:row["pass_capture"]=False;row["error"]=repr(e)
            rows.append(row)
            (out/"results.json").write_text(json.dumps(rows,indent=2))
            print("CAPTURE",json.dumps({k:v for k,v in row.items() if not k.startswith("geometry")}),flush=True)
finally:
    driver.quit()
