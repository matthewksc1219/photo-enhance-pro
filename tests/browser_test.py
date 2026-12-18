#!/usr/bin/env python3
"""Playwright browser test + screenshots (mobile/tablet/desktop).
Usage: python3 tests/browser_test.py [base_url] [screenshot_dir]
Requires: pip install playwright && playwright install chromium"""
import json, os, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8931'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else 'screenshots'
os.makedirs(SHOTS, exist_ok=True)
fails = []
def check(name, cond):
    print(('  ok - ' if cond else '  FAIL - ') + name)
    if not cond:
        fails.append(name)

with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    for label, w, h in [('mobile', 390, 844), ('tablet', 834, 1112), ('desktop', 1280, 900)]:
        pg = b.new_page(viewport={'width': w, 'height': h})
        external = []
        pg.on('request', lambda r: external.append(r.url) if '127.0.0.1' not in r.url and 'localhost' not in r.url else None)
        pg.goto(BASE + '/?autotest=1')
        pg.wait_for_function("document.title==='AUTOTEST-DONE'", timeout=30000)
        data = json.loads(pg.inner_text('#autotest-results'))
        check(f'{label} autotest {data["passed"]}/{data["total"]}', data['passed'] == data['total'])
        for r in data['results']:
            if not r['pass']:
                print('    failed:', r['name'])
        check(f'{label} no external requests in local mode', len(external) == 0)
        overflow = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check(f'{label} no horizontal overflow ({overflow}px)', overflow <= 1)
        pg.goto(BASE + '/')
        pg.wait_for_load_state('networkidle')
        pg.screenshot(path=os.path.join(SHOTS, f'clearphoto-{label}.png'), full_page=False)
        pg.close()
    b.close()
print('FAILED' if fails else 'ALL BROWSER TESTS PASSED', fails)
sys.exit(1 if fails else 0)
