import json, os, time, traceback
from selenium import webdriver
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys

routes = ["/","/answers.html","/answers/faith.html","/atonement.html","/ask.html","/art.html","/come-follow-me.html","/pioneers.html","/church-history.html","/search.html","/timelines/life-of-christ-journey-map.html","/answers/grief-and-faith.html"]
browser=os.environ["BROWSER"]
options = webdriver.SafariOptions() if browser=="safari" else webdriver.FirefoxOptions()
if browser=="firefox": options.add_argument("-headless")
driver = webdriver.Safari(options=options) if browser=="safari" else webdriver.Firefox(options=options)
driver.set_page_load_timeout(40)
rows=[]
try:
    print("ACTUAL_BROWSER",json.dumps(driver.capabilities,default=str),flush=True)
    for route in routes:
        for width,height in [(1366,900),(768,900)]:
            result={"route":route,"requested_window_width":width}
            try:
                driver.set_window_size(width,height)
                driver.get("https://focuschrist.com"+route)
                WebDriverWait(driver,25).until(lambda d:d.execute_script("return document.readyState")=="complete")
                driver.execute_async_script("const done=arguments[0]; document.fonts.ready.then(done)")
                result.update(driver.execute_script("""
                    const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
                    const headings=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible).map(e=>[e.tagName,e.innerText]);
                    const skips=[...document.querySelectorAll('a[href]')].filter(e=>/skip to main content/i.test(e.textContent)).map(e=>({href:e.getAttribute('href'),tabIndex:e.tabIndex}));
                    return {url:location.href,title:document.title,width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,lang:document.documentElement.lang,h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length,missingAlt:document.querySelectorAll('img:not([alt])').length,positiveTabIndex:document.querySelectorAll('[tabindex]').length?[...document.querySelectorAll('[tabindex]')].filter(e=>e.tabIndex>0).length:0,skips,headings}
                """))
                if result["width"]+1<result["scrollWidth"]: result["overflow"]=True
                if route in ["/answers/faith.html","/come-follow-me.html"]:
                    needle="Mosiah 4:9" if "faith" in route else "Luke 1:37"
                    matches=[a for a in driver.find_elements(By.CSS_SELECTOR,"a,button") if needle in a.text and a.is_displayed()]
                    if matches:
                        a=matches[0]
                        driver.execute_script("arguments[0].scrollIntoView({block:'center'}); arguments[0].focus()",a)
                        a.send_keys(Keys.ENTER)
                        time.sleep(2)
                        result["scripture"] = driver.execute_script("return [...document.querySelectorAll('dialog,[role=dialog]')].filter(e=>e.getClientRects().length && getComputedStyle(e).visibility!=='hidden').map(e=>({text:e.innerText.slice(0,500),links:[...e.querySelectorAll('a[href]')].map(a=>({href:a.href,visible:!!a.getClientRects().length}))}))")
                        driver.switch_to.active_element.send_keys(Keys.ESCAPE)
                        result["focus_restored"]=driver.execute_script("return document.activeElement===arguments[0]",a)
                print(json.dumps(result,ensure_ascii=False),flush=True)
            except Exception as ex:
                result["error"]=str(ex)
                print(json.dumps(result),flush=True)
            rows.append(result)
finally:
    with open("qa-"+browser+".json","w") as f: json.dump(rows,f,indent=2)
    driver.quit()
