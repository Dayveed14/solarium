"""Accessibility scan (axe-core, WCAG 2.0/2.1 A and AA) across the main journeys, public and signed in, desktop and phone.
   Run: DB_NAME=<db> python3 e2e/a11y.py <api-log> <out-dir> [path-to-axe.min.js]   (API on :4000, built client on :4173)
   Fails on any serious or critical finding; moderate and minor findings are listed but do not fail the run."""
import json, os, re, sys, time
from collections import defaultdict
from playwright.sync_api import sync_playwright

API_LOG, OUT = sys.argv[1], sys.argv[2]
AXE = sys.argv[3] if len(sys.argv) > 3 else '/tmp/axe/node_modules/axe-core/axe.min.js'
os.makedirs(OUT, exist_ok=True)
BASE, PW, STAMP = 'http://localhost:4173', 'Passw0rd!long', int(time.time())
DBN = os.environ.get('DB_NAME', 'solalium')
AXE_SRC = open(AXE).read()

def code_for(email):
    for _ in range(40):
        m = re.findall(r'Verification code for ' + re.escape(email) + r': (\d{6})', open(API_LOG, errors='ignore').read())
        if m: return m[-1]
        time.sleep(0.25)
    raise RuntimeError('no code')

def account(req, role, name, email, extra=None):
    r = req.post('/api/auth/register', data={'role': role, 'fullName': name, 'email': email, 'phone': '08031234567', 'password': PW,
        'address': {'line': '12 Test Street', 'state': 'lagos', 'areaId': 'yaba'}, **(extra or {})}); assert r.ok, r.text()
    r = req.post('/api/auth/verify-otp', data={'email': email, 'role': role, 'code': code_for(email)}); assert r.ok, r.text()
    if role == 'vendor':
        os.system(f"""mysql {DBN} -e "UPDATE vendor_profiles vp JOIN users u ON u.id = vp.user_id SET vp.verification_status='verified', vp.verified_at=UTC_TIMESTAMP() WHERE u.email='{email}'" """)

PUBLIC = ['/', '/guide', '/terms', '/partners', '/blog', '/assess', '/assess/solar', '/shop', '/cart', '/signup', '/login', '/forgot-password']
CUSTOMER = ['/app', '/app/shop', '/app/orders', '/app/profile', '/app/notifications', '/app/password', '/app/installations', '/app/repairs']
VENDOR = ['/app', '/app/orders', '/app/profile']
found = defaultdict(lambda: {'impact': '', 'help': '', 'pages': set(), 'nodes': set(), 'n': 0})

def scan(page, path, who):
    page.goto(BASE + path); page.wait_for_load_state('networkidle')
    # scroll through the page so scroll-reveal sections have finished fading in; axe would otherwise measure them mid-fade
    page.evaluate("async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); }")
    page.wait_for_timeout(900)
    page.evaluate(AXE_SRC)
    res = page.evaluate("axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })")
    for v in res['violations']:
        f = found[v['id']]; f['impact'] = v['impact']; f['help'] = v['help']; f['pages'].add(f'{who}:{path}'); f['n'] += len(v['nodes'])
        for n in v['nodes'][:3]: f['nodes'].add(n['target'][0] if isinstance(n['target'][0], str) else str(n['target'][0]))
    return len(res['violations'])

with sync_playwright() as p:
    b = p.chromium.launch()
    for label, args in [('desktop', {'viewport': {'width': 1280, 'height': 800}}), ('phone', {**p.devices['iPhone 13']})]:
        ip = f'10.{93 if label == "desktop" else 94}.{STAMP % 250}.1'
        pub = b.new_context(**args, base_url=BASE, extra_http_headers={'X-Forwarded-For': ip}); pg = pub.new_page()
        for path in PUBLIC: print(f'  [{label}] public {path}: {scan(pg, path, label + "/public")} rule(s) failing')
        cust = b.new_context(**args, base_url=BASE, extra_http_headers={'X-Forwarded-For': ip.replace('.1', '.2')}); account(cust.request, 'individual', 'A11y Customer', f'a11y-c-{label}-{STAMP}@example.test'); cp = cust.new_page()
        for path in CUSTOMER: print(f'  [{label}] customer {path}: {scan(cp, path, label + "/customer")} rule(s) failing')
        ven = b.new_context(**args, base_url=BASE, extra_http_headers={'X-Forwarded-For': ip.replace('.1', '.3')}); account(ven.request, 'vendor', 'A11y Vendor', f'a11y-v-{label}-{STAMP}@example.test', {'companyName': 'A11y Ltd', 'vendorType': 'company'}); vp = ven.new_page()
        for path in VENDOR: print(f'  [{label}] vendor {path}: {scan(vp, path, label + "/vendor")} rule(s) failing')
    b.close()

out = [{'rule': k, 'impact': v['impact'], 'help': v['help'], 'occurrences': v['n'], 'pages': sorted(v['pages'])[:6], 'examples': sorted(v['nodes'])[:4]} for k, v in found.items()]
order = {'critical': 0, 'serious': 1, 'moderate': 2, 'minor': 3}
out.sort(key=lambda r: (order.get(r['impact'], 9), -r['occurrences']))
json.dump(out, open(f'{OUT}/a11y.json', 'w'), indent=1)
for r in out: print(f"  {r['impact']:9} {r['rule']:28} x{r['occurrences']:<4} {r['help']} | e.g. {r['examples'][:2]}")
bad = [r for r in out if r['impact'] in ('critical', 'serious')]
print('Accessibility scan finished:', 'no serious or critical findings.' if not bad else f'{len(bad)} serious/critical rule(s) failing.')
sys.exit(1 if bad else 0)
