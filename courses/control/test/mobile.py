import asyncio, subprocess, time, pathlib
from playwright.async_api import async_playwright
ROOT = pathlib.Path('/home/claude/ctl/app'); SH = ROOT / 'test' / 'shots'
async def main():
    srv = subprocess.Popen(['python3','-m','http.server','4175','-d',str(ROOT/'dist')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
            pg = await b.new_page(viewport={'width': 400, 'height': 860}, device_scale_factor=2)
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            for r in ['home', 'sim', 'l-specs', 'l-f-complex', 'l-f-roots', 'l-rlc-impedance', 'l-bd-practice', 'l-find-the-time', 'lab-midsem-bd', 'lab-midsem-rlc']:
                await pg.goto(f'http://localhost:4175/index.html#{r}', wait_until='networkidle')
                h = await pg.evaluate("document.body.scrollHeight"); y = 0
                while y < h:
                    await pg.evaluate(f"window.scrollTo(0,{y})"); await pg.wait_for_timeout(250); y += 700
                await pg.evaluate("window.scrollTo(0,0)"); await pg.wait_for_timeout(1300)
                await pg.screenshot(path=str(SH / f'm-{r}.png'), full_page=True)
                ow = await pg.evaluate("document.documentElement.scrollWidth")
                print(r, 'scrollWidth', ow)
            print('errors', errs or 'none')
            await b.close()
    finally:
        srv.terminate()
asyncio.run(main())
