"""LEASE: a lease request is accepted, the customer sees the deposit and monthly terms, ticks two boxes, pays the deposit, and the plan shows. (Based on request_pay.)
   Request to order, seen through a real browser (desktop and phone): a vendor accepts a request, the customer is alerted live,
   reviews the price with delivery, must tick the Terms, pays, and the vendor sees an order. (Header below is from the bell test.)
   A vendor sits on their Orders page; a customer pays; the vendor must see the pop-up, the bell count, the tab title and the
   new order itself, without pressing anything. Then the vendor accepts and the customer gets the same kind of alert.
   Run:  DB_NAME=<db> python3 e2e/bell.py <api-log-file> <screenshots-dir>
   Needs the API on :4000 (simulation mode, TRUST_PROXY=1, CLIENT_ORIGIN=http://localhost:4173) and the built client on :4173."""
import json, os, re, sys, time
from playwright.sync_api import sync_playwright, expect

API_LOG, SHOTS = sys.argv[1], sys.argv[2]
os.makedirs(SHOTS, exist_ok=True)
BASE, PW, STAMP = 'http://localhost:4173', 'Passw0rd!long', int(time.time())
DBN = os.environ.get('DB_NAME', 'solalium')
problems = []

def code_for(email):
    for _ in range(40):
        m = re.findall(r'Verification code for ' + re.escape(email) + r': (\d{6})', open(API_LOG, errors='ignore').read())
        if m: return m[-1]
        time.sleep(0.25)
    raise RuntimeError('no code for ' + email)

def ok(r, what):
    assert r.ok, f'{what}: {r.status} {r.text()[:200]}'
    return r.json()

def account(req, role, name, email, area):
    ok(req.post('/api/auth/register', data={'role': role, 'fullName': name, 'email': email, 'phone': '08031234567', 'password': PW,
        'address': {'line': '12 Test Street', 'state': 'lagos', 'areaId': area}, **({'companyName': name + ' Ltd', 'vendorType': 'company'} if role == 'vendor' else {})}), 'register ' + role)
    ok(req.post('/api/auth/verify-otp', data={'email': email, 'role': role, 'code': code_for(email)}), 'verify ' + role)
    if role == 'vendor':
        os.system(f"""mysql {DBN} -e "UPDATE vendor_profiles vp JOIN users u ON u.id = vp.user_id SET vp.verification_status = 'verified', vp.verified_at = UTC_TIMESTAMP() WHERE u.email = '{email}'" """)

def sql(q):
    path = f'/tmp/rq-{STAMP}.sql'
    open(path, 'w').write(q + ';')
    assert os.system(f'mysql {DBN} < {path}') == 0, q

def run(p, label, ctx_args, ip):
    b = p.chromium.launch()
    vctx = b.new_context(**ctx_args, base_url=BASE, extra_http_headers={'X-Forwarded-For': ip})
    cctx = b.new_context(**ctx_args, base_url=BASE, extra_http_headers={'X-Forwarded-For': ip.rsplit('.', 1)[0] + '.' + str(int(ip.rsplit('.', 1)[1]) + 1)})
    vend, cust = f'ls-v-{label}-{STAMP}@example.test', f'ls-c-{label}-{STAMP}@example.test'
    account(vctx.request, 'vendor', f'Lease Vendor {label}', vend, 'ikeja')
    account(cctx.request, 'individual', f'Lease Customer {label}', cust, 'yaba')
    def mk(cat, name, rating, volt, price, extra=None):
        return ok(vctx.request.post('/api/vendor/products', data={'category': cat, 'name': name, 'rating': rating, 'systemVoltage': volt, 'price': price, 'inStock': True, 'status': 'active', **(extra or {})}), 'product')['product']['id']
    items = [{'productId': mk('panel', 'LS panel', 550, None, 100000), 'qty': 6}, {'productId': mk('inverter', 'LS inv', 5, 48, 400000), 'qty': 1},
             {'productId': mk('battery', 'LS bat', 5, 48, 600000, {'batteryType': 'lithium'}), 'qty': 1}]
    deal = ok(vctx.request.post('/api/vendor/deals', data={'title': f'Lease starter {label}', 'items': items, 'installationIncluded': True, 'buyPrice': 1500000,
              'lease': {'depositPct': 30, 'tenors': [3, 6, 12]}, 'status': 'active'}), 'deal')['deal']['id']
    summary = json.dumps({'offer': {'plan': 'lease', 'termMonths': 3, 'upfront': 450000, 'monthly': 390000}, 'deal': {'title': f'Lease starter {label}', 'specs': {'panelKwp': 3.3, 'inverterKva': 5, 'batteryKwh': 5}}, 'needs': {'segment': 'home', 'discoName': 'AEDC', 'kwhPerDay': 8, 'requirement': {'panelKwp': 3, 'inverterKva': 4, 'batteryKwh': 5}}}).replace("'", "''")
    sql(f"INSERT INTO quote_requests (customer_id, vendor_id, kind, deal_id, plan, upfront_price, monthly_price, summary_json) SELECT c.id, v.id, 'deal', {deal}, 'lease', 450000, 390000, '{summary}' FROM users c, users v WHERE c.email = '{cust}' AND v.email = '{vend}'")

    cp = cctx.new_page(); cp.on('pageerror', lambda e: problems.append(f'{label} customer page error: {e}'))
    cp.goto('/app'); cp.wait_for_load_state('networkidle')
    vp = vctx.new_page(); vp.on('pageerror', lambda e: problems.append(f'{label} vendor page error: {e}'))
    vp.goto('/app/requests'); vp.wait_for_load_state('networkidle')
    assert vp.get_by_text('Mark won').count() == 0, 'a lease request has no won/lost buttons'
    vp.get_by_role('button', name='Accept and send payment link').click()
    expect(vp.get_by_text('Payment link sent').first).to_be_visible()
    expect(cp.get_by_role('link', name='Review and pay')).to_be_visible(timeout=40000)
    cp.get_by_role('link', name='Review and pay').click(); cp.wait_for_url(re.compile(r'/app/requests/\d+/pay'))
    expect(cp.get_by_text('Pay today')).to_be_visible(); expect(cp.get_by_text('Then 3 monthly payments')).to_be_visible()
    expect(cp.get_by_text('₦390,000').first).to_be_visible()
    pay = cp.get_by_role('button', name=re.compile('^Pay'))
    assert pay.is_disabled(), 'Pay is disabled until both boxes are ticked'
    cp.get_by_label(re.compile('I have read and agree')).check()
    assert pay.is_disabled(), 'one box is not enough for a lease'
    cp.get_by_label(re.compile('card will be saved')).check()
    assert pay.is_enabled()
    cp.screenshot(path=f'{SHOTS}/{label}-lease-pay.png')
    assert cp.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'no sideways scrolling on the lease pay page'
    pay.click(); cp.wait_for_url(re.compile('/checkout/mock'), timeout=15000)
    cp.get_by_role('button', name=re.compile('pay|confirm|simulate', re.I)).first.click()
    cp.wait_for_timeout(3000)
    print(f'  ✓ [{label}] customer saw deposit and monthly terms, ticked both boxes, paid the deposit')
    cp.goto('/app'); cp.wait_for_load_state('networkidle')
    expect(cp.get_by_text('Your monthly plans')).to_be_visible(timeout=20000)
    cp.get_by_role('link', name='View plan').first.click(); cp.wait_for_url(re.compile(r'/app/leases/'))
    expect(cp.get_by_text('Deposit paid', exact=True)).to_be_visible(); expect(cp.get_by_text('Waiting for delivery').first).to_be_visible()
    cp.screenshot(path=f'{SHOTS}/{label}-lease-detail.png')
    assert cp.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'no sideways scrolling on the plan page'
    vp.goto('/app/lease-plans'); vp.wait_for_load_state('networkidle'); expect(vp.get_by_text(f'Lease starter {label}').first).to_be_visible()
    vp.screenshot(path=f'{SHOTS}/{label}-vendor-leases.png')
    print(f'  ✓ [{label}] plan page, dashboard section and vendor lease list all show the plan')
    b.close()

with sync_playwright() as p:
    for label, args, ip in [('desktop', {'viewport': {'width': 1280, 'height': 800}}, f'10.88.{STAMP % 250}.10'),
                            ('mobile', {**p.devices['iPhone 13']}, f'10.89.{STAMP % 250}.10')]:
        try: run(p, label, args, ip)
        except Exception as e:
            problems.append(f'{label}: {type(e).__name__}: {str(e)[:400]}'); print(f'  ✗ [{label}] {e}')
if problems:
    print('\nPROBLEMS:'); [print(' -', x) for x in problems]; sys.exit(1)
print('\nLease plans work on desktop and phone.')
