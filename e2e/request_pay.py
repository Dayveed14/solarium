"""Request to order, seen through a real browser (desktop and phone): a vendor accepts a request, the customer is alerted live,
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
    vend, cust = f'rq-v-{label}-{STAMP}@example.test', f'rq-c-{label}-{STAMP}@example.test'
    account(vctx.request, 'vendor', f'Req Vendor {label}', vend, 'ikeja')
    account(cctx.request, 'individual', f'Req Customer {label}', cust, 'yaba')
    prod = ok(vctx.request.post('/api/vendor/products', data={'category': 'panel', 'name': f'Req panel {label}', 'rating': 550, 'systemVoltage': None, 'price': 100000, 'inStock': True, 'status': 'active'}), 'product')['product']['id']
    summary = json.dumps({'needs': {'segment': 'home', 'discoName': 'AEDC', 'kwhPerDay': 3, 'requirement': {'panelKwp': 1, 'inverterKva': 1, 'batteryKwh': 2}},
                          'subtotal': 100000, 'lines': [{'productId': prod, 'name': 'Req panel', 'qty': 1, 'lineTotal': 100000, 'rating': 550, 'category': 'panel'}],
                          'wholeSystem': {'otherVendors': []}}).replace("'", "''")
    sql(f"INSERT INTO quote_requests (customer_id, vendor_id, kind, plan, upfront_price, summary_json) SELECT c.id, v.id, 'diy', 'buy', 100000, '{summary}' FROM users c, users v WHERE c.email = '{cust}' AND v.email = '{vend}'")

    cp = cctx.new_page(); cp.on('pageerror', lambda e: problems.append(f'{label} customer page error: {e}'))
    cp.goto('/app'); cp.wait_for_load_state('networkidle')
    expect(cp.get_by_text('Your requests to vendors')).to_be_visible(); expect(cp.get_by_text('Review and pay')).to_have_count(0)

    vp = vctx.new_page(); vp.on('pageerror', lambda e: problems.append(f'{label} vendor page error: {e}'))
    vp.goto('/app/requests'); vp.wait_for_load_state('networkidle')
    assert vp.get_by_text('Mark won').count() == 0, 'a buy request has no won/lost buttons any more'
    vp.screenshot(path=f'{SHOTS}/{label}-vendor-request.png')
    vp.get_by_role('button', name='Accept and send payment link').click()
    expect(vp.get_by_text('Payment link sent').first).to_be_visible()
    print(f'  ✓ [{label}] vendor accepted: the page now says the payment link was sent')

    # the customer is alerted without reloading and the row offers "Review and pay"
    cp.wait_for_selector('.toast:has-text("accepted")', timeout=40000)
    expect(cp.get_by_role('link', name='Review and pay')).to_be_visible(timeout=40000)
    cp.screenshot(path=f'{SHOTS}/{label}-customer-accepted.png')
    cp.get_by_role('link', name='Review and pay').click(); cp.wait_for_url(re.compile(r'/app/requests/\d+/pay'))
    expect(cp.get_by_text('Delivery', exact=True)).to_be_visible(); expect(cp.get_by_text('Total', exact=True)).to_be_visible()
    pay = cp.get_by_role('button', name=re.compile('^Pay'))
    assert pay.is_disabled(), 'Pay stays disabled until the Terms are ticked'
    with cp.expect_popup() as pop: cp.get_by_role('link', name='Purchase & Payment Terms').click()
    terms = pop.value; terms.wait_for_load_state(); expect(terms.get_by_role('heading', name='Purchase & Payment Terms')).to_be_visible(); terms.close()
    cp.get_by_label(re.compile('I have read and agree')).check()
    cp.screenshot(path=f'{SHOTS}/{label}-customer-pay.png')
    assert cp.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'no sideways scrolling on the pay page'
    pay.click(); cp.wait_for_url(re.compile('/checkout/mock'), timeout=15000)
    cp.get_by_role('button', name=re.compile('pay|confirm|simulate', re.I)).first.click()
    cp.wait_for_timeout(2500)
    print(f'  ✓ [{label}] customer saw the price with delivery, read the Terms in a new tab, ticked the box and paid')

    cp.goto('/app'); cp.wait_for_load_state('networkidle')
    expect(cp.get_by_text('Paid').first).to_be_visible(); expect(cp.get_by_role('link', name='View order')).to_be_visible()
    vp.goto('/app/orders'); vp.wait_for_load_state('networkidle')
    expect(vp.get_by_text(re.compile(r'SL-[A-Z0-9]{8}')).first).to_be_visible()
    vp.goto('/app/requests'); vp.wait_for_load_state('networkidle'); expect(vp.get_by_text('Paid').first).to_be_visible()
    print(f'  ✓ [{label}] the request shows Paid, and the vendor has a real order to accept')
    b.close()

with sync_playwright() as p:
    for label, args, ip in [('desktop', {'viewport': {'width': 1280, 'height': 800}}, f'10.86.{STAMP % 250}.10'),
                            ('mobile', {**p.devices['iPhone 13']}, f'10.87.{STAMP % 250}.10')]:
        try: run(p, label, args, ip)
        except Exception as e:
            problems.append(f'{label}: {type(e).__name__}: {str(e)[:400]}'); print(f'  ✗ [{label}] {e}')
if problems:
    print('\nPROBLEMS:'); [print(' -', x) for x in problems]; sys.exit(1)
print('\nRequest to order works on desktop and phone.')
