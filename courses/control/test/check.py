import asyncio, sys, subprocess, time, json, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path('/home/claude/ctl/app')
SHOTS = ROOT / 'test' / 'shots'
SHOTS.mkdir(exist_ok=True)

LESSONS = ['f-control','f-complex','f-roots','f-de','laplace','partial-fractions','transfer-functions','rlc-impedance','block-diagrams','bd-practice','signal-flow','poles-zeros','first-order','second-order','s-plane','specs','find-the-time','design-region','dominant-poles','stability','routh','routh-special','sse','error-constants','disturbance-sensitivity','root-locus','root-locus-examples','compensation']
TOPICS = ['foundations','modelling','structure','first-order','second-order','specs','stability','sse','locus','midsem-bd','midsem-time','midsem-rlc']
CH = ['os-ts','notes-design','peak-time','period-2','dominant','no-overshoot','locus-707','locus-crossing','ramp-error']

async def main():
    srv = subprocess.Popen(['python3','-m','http.server','4173','-d',str(ROOT/'dist')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    shots = set(sys.argv[1].split(',')) if len(sys.argv) > 1 else set()
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
            pg = await b.new_page(viewport={'width': 1440, 'height': 900})
            errs = []
            pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
            pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' and 'ERR_TUNNEL_CONNECTION_FAILED' not in m.text else None)  # blocked thumbnail hosts in this sandbox
            await pg.goto('http://localhost:4173/index.html', wait_until='networkidle')
            await pg.wait_for_timeout(1200)
            routes = ['home'] + ['l-' + l for l in LESSONS] + ['sim', 'lab'] + ['lab-' + t for t in TOPICS] + ['challenges'] + ['ch-' + c for c in CH]
            bad = []
            for r in routes:
                n0 = len(errs)
                await pg.evaluate(f"location.hash='#{r}'")
                await pg.wait_for_timeout(1100 if r.startswith('l-') else 700)
                txt = await pg.evaluate("document.body.innerText")
                if 'NaN' in txt or 'Unknown widget' in txt or ('undefined' in txt and 'It is undefined' not in txt):
                    i = max(txt.find('NaN'), txt.find('undefined'), txt.find('Unknown widget'))
                    bad.append((r, txt[max(0,i-80):i+40].replace('\n',' ')))
                ke = await pg.evaluate("document.querySelectorAll('.katex-error').length")
                if ke: bad.append((r, f'{ke} katex errors: ' + await pg.evaluate("[...document.querySelectorAll('.katex-error')].slice(0,3).map(e=>e.title||e.textContent).join(' | ')")))
                if len(errs) > n0: bad.append((r, errs[n0:]))
                if r in shots:
                    h = await pg.evaluate("document.body.scrollHeight")
                    y = 0
                    while y < h:
                        await pg.evaluate(f"window.scrollTo(0,{y})")
                        await pg.wait_for_timeout(350)
                        y += 700
                    await pg.evaluate("window.scrollTo(0,0)")
                    await pg.wait_for_timeout(1500)
                    await pg.screenshot(path=str(SHOTS / f'{r}.png'), full_page=True)
            # every preset in the simulator
            await pg.evaluate("location.hash='#sim'")
            await pg.wait_for_timeout(600)
            ids = await pg.evaluate("[...document.querySelectorAll('select option')].map(o=>o.value).filter(Boolean)")
            for pid in ids:
                n0 = len(errs)
                await pg.select_option('select', pid)
                await pg.wait_for_timeout(950)
                txt = await pg.evaluate("document.querySelector('main').innerText")
                if 'NaN' in txt: bad.append(('preset ' + pid, 'NaN in readouts: ' + txt[txt.find('NaN')-80:txt.find('NaN')+20].replace('\n',' ')))
                if len(errs) > n0: bad.append(('preset ' + pid, errs[n0:]))
                if 'preset-' + pid in shots:
                    await pg.screenshot(path=str(SHOTS / f'preset-{pid}.png'), full_page=False)
            print('routes checked:', len(routes), ' presets checked:', len(ids))
            print('PROBLEMS:' if bad else 'ALL CLEAN')
            for x in bad: print(' ', x)
            await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
