"""Festive module: on from 1 Dec to 6 Jan by itself, off outside, with a visitor switch that is remembered.
   Run: python3 e2e/seasonal.py <screenshots-dir>   (built client on :4173; no API needed)"""
import os, sys
from playwright.sync_api import sync_playwright, expect

SHOTS = sys.argv[1]; os.makedirs(SHOTS, exist_ok=True)
BASE = 'http://localhost:4173'
CASES = [('2026-11-30T12:00:00', False), ('2026-12-01T00:30:00', True), ('2026-12-27T20:35:00', True), ('2027-01-06T23:30:00', True),
         ('2027-01-07T00:30:00', False), ('2027-06-15T12:00:00', False)]

with sync_playwright() as p:
    b = p.chromium.launch()
    for when, on in CASES:
        ctx = b.new_context(viewport={'width': 1280, 'height': 800}); pg = ctx.new_page()
        pg.clock.set_fixed_time(when); pg.goto(BASE + '/'); pg.wait_for_load_state('networkidle')
        banner = pg.get_by_text('Merry Christmas & Happy New Year')
        if on:
            expect(banner).to_be_visible(); expect(pg.locator('.festive-snow')).to_have_count(1); expect(pg.locator('.festive-lights .bulb')).to_have_count(60)
            assert pg.evaluate("getComputedStyle(document.querySelector('.festive-snow')).pointerEvents") == 'none'
        else:
            expect(banner).to_have_count(0); expect(pg.locator('.festive-switch')).to_have_count(0); expect(pg.locator('.festive-snow')).to_have_count(0)
        print(f"  ✓ {when[:10]}: {'festive on' if on else 'nothing shown'}")
        ctx.close()

    ctx = b.new_context(viewport={'width': 1280, 'height': 800}); pg = ctx.new_page()
    pg.clock.set_fixed_time('2026-12-27T20:35:00'); pg.goto(BASE + '/'); pg.wait_for_load_state('networkidle'); pg.wait_for_timeout(1500)
    pg.screenshot(path=f'{SHOTS}/festive-on.png')
    # snow really draws: some canvas pixels are non-transparent
    assert pg.evaluate("(() => { const c = document.querySelector('.festive-snow'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; })()"), 'snow is drawn'
    pg.get_by_role('button', name='Festive: on').click()
    expect(pg.get_by_text('Merry Christmas & Happy New Year')).to_have_count(0); expect(pg.locator('.festive-snow')).to_have_count(0)
    pg.reload(); pg.wait_for_load_state('networkidle')
    expect(pg.get_by_role('button', name='Festive: off')).to_be_visible(); expect(pg.get_by_text('Merry Christmas & Happy New Year')).to_have_count(0)
    pg.screenshot(path=f'{SHOTS}/festive-off.png')
    pg.get_by_role('button', name='Festive: off').click(); expect(pg.get_by_text('Merry Christmas & Happy New Year')).to_be_visible()
    print('  ✓ the switch turns it off, remembers that after a reload, and turns it back on')
    ctx.close()

    m = b.new_context(**p.devices['iPhone 13']); mp = m.new_page(); mp.clock.set_fixed_time('2026-12-27T20:35:00')
    mp.goto(BASE + '/'); mp.wait_for_load_state('networkidle'); mp.wait_for_timeout(800)
    assert mp.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'no sideways scrolling on a phone'
    mp.screenshot(path=f'{SHOTS}/festive-phone.png'); print('  ✓ phone: no sideways scrolling')

    r = b.new_context(reduced_motion='reduce', viewport={'width': 1280, 'height': 800}); rp = r.new_page(); rp.clock.set_fixed_time('2026-12-27T20:35:00')
    rp.goto(BASE + '/'); rp.wait_for_load_state('networkidle'); rp.wait_for_timeout(800)
    assert not rp.evaluate("(() => { const c = document.querySelector('.festive-snow'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; })()"), 'no snow with reduced motion'
    print('  ✓ reduced motion: lights and banner still, no falling snow')
    b.close()
print('Festive checks passed.')
