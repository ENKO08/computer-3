import asyncio, subprocess, time, pathlib
from playwright.async_api import async_playwright
ROOT = pathlib.Path('/home/claude/ctl/app')
SH = ROOT / 'test' / 'shots'

XF = """(z) => { const s = window.__locus.simStore.get(); const cv = document.querySelector('canvas[role=application]'); const r = cv.getBoundingClientRect();
  const v = s.view; const sc = Math.min(r.width / v.span, r.height / v.spanY);
  return [r.left + r.width/2 + (z[0]-v.cx)*sc, r.top + r.height/2 - (z[1]-v.cy)*sc]; }"""

async def drag(pg, a, b, steps=12):
    p0 = await pg.evaluate(f"({XF})({a})"); p1 = await pg.evaluate(f"({XF})({b})")
    await pg.mouse.move(*p0); await pg.mouse.down()
    for i in range(1, steps+1):
        await pg.mouse.move(p0[0] + (p1[0]-p0[0])*i/steps, p0[1] + (p1[1]-p0[1])*i/steps)
        await pg.wait_for_timeout(16)
    await pg.mouse.up(); await pg.wait_for_timeout(250)

async def main():
    srv = subprocess.Popen(['python3','-m','http.server','4174','-d',str(ROOT/'dist')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
            pg = await b.new_page(viewport={'width': 1440, 'height': 1000})
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto('http://localhost:4174/index.html#sim', wait_until='networkidle')
            await pg.wait_for_timeout(800)
            await pg.select_option('select', 'under-a3'); await pg.wait_for_timeout(1000)
            it = await pg.evaluate("window.__locus.simStore.get().items[0]")
            print('start', it)
            await drag(pg, [-1.5, 2.598], [-1.5, 1.0])
            it = await pg.evaluate("window.__locus.simStore.get().items[0]"); print('after drag down', it)
            await drag(pg, [-1.5, 1.0], [-1.5, -1.2])
            it = await pg.evaluate("window.__locus.simStore.get().items[0]"); print('after crossing (expect q<0)', it)
            sysinfo = await pg.evaluate("(() => { const s = window.__locus.simStore.system(); return [s.stability.kind, s.info.os, s.poles.map(p=>p.re.toFixed(3)+','+p.im.toFixed(3))] })()")
            print('system', sysinfo)
            # drag the right real pole upward to re-form a complex pair
            await drag(pg, [-1.5 + 1.2, 0], [-0.8, 2.2])
            it = await pg.evaluate("window.__locus.simStore.get().items[0]"); print('after lifting (expect q>0)', it)
            # into the RHP
            await drag(pg, [-0.8, 2.2], [0.6, 2.0])
            txt = await pg.evaluate("document.querySelector('main').innerText")
            print('unstable badge present:', 'Unstable' in txt or 'UNSTABLE' in txt)
            await pg.wait_for_timeout(600)
            await pg.screenshot(path=str(SH / 'i-unstable.png'))
            # snap to the jw axis
            await drag(pg, [0.6, 2.0], [0.02, 2.0])
            st = await pg.evaluate("window.__locus.simStore.system().stability.kind"); print('after snapping to axis:', st)
            # root locus: Example 3 and scrub
            await pg.select_option('select', 'rl-ex3'); await pg.wait_for_timeout(1200)
            K0 = await pg.evaluate("window.__locus.simStore.get().K")
            cl = await pg.evaluate("window.__locus.simStore.system().clPoles.map(p=>[p.re,p.im])")
            up = max(cl, key=lambda c: c[1])
            await drag(pg, up, [0.0, 3.16], steps=20)
            K1 = await pg.evaluate("window.__locus.simStore.get().K")
            st = await pg.evaluate("window.__locus.simStore.system().stability.kind")
            print('locus scrub K', K0, '->', round(K1,1), st)
            await pg.wait_for_timeout(700)
            await pg.screenshot(path=str(SH / 'i-locus.png'))
            # sweep button
            await pg.get_by_text('Sweep K').click(); await pg.wait_for_timeout(2500)
            K2 = await pg.evaluate("window.__locus.simStore.get().K"); print('during sweep K =', round(K2, 2))
            # challenge: os-ts — drag into region
            await pg.evaluate("location.hash='#ch-os-ts'"); await pg.wait_for_timeout(900)
            # the challenge store is local; drag with geometry derived from its own canvas/view: read via the hint of the setup (pair at -0.5±2.5j, view cx -2.5 span 9 spanY 8)
            cvb = await pg.evaluate("(() => { const r = document.querySelector('canvas[role=application]').getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })()")
            def X(z):
                l,t,w,h = cvb; sc = min(w/9, h/8); return [l + w/2 + (z[0]+2.5)*sc, t + h/2 - z[1]*sc]
            a = X([-0.5, 2.5]); bb = X([-3.2, 2.0])
            await pg.mouse.move(*a); await pg.mouse.down()
            for i in range(1, 16):
                await pg.mouse.move(a[0]+(bb[0]-a[0])*i/15, a[1]+(bb[1]-a[1])*i/15); await pg.wait_for_timeout(16)
            await pg.mouse.up(); await pg.wait_for_timeout(1800)
            txt = await pg.evaluate("document.querySelector('main').innerText")
            print('challenge solved:', 'All specs met' in txt)
            await pg.screenshot(path=str(SH / 'i-challenge.png'))
            print('page errors:', errs or 'none')
            await b.close()
    finally:
        srv.terminate()
asyncio.run(main())
