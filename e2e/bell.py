"""The bell and pop-up alerts, seen through a real browser (desktop and phone).
   A vendor sits on their Orders page; a customer pays; the vendor must see the pop-up, the bell count, the tab title and the
   new order itself, without pressing anything. Then the vendor accepts and the customer gets the same kind of alert.
   Run:  DB_NAME=<db> python3 e2e/bell.py <api-log-file> <screenshots-dir>
   Needs the API on :4000 (simulation mode, TRUST_PROXY=1, CLIENT_ORIGIN=http://localhost:4173) and the built client on :4173."""
import os, re, sys, time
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

def run(p, label, ctx_args, ip):
    b = p.chromium.launch()
    hdr = {'X-Forwarded-For': ip}
    vctx = b.new_context(**ctx_args, base_url=BASE, extra_http_headers=hdr)
    cctx = b.new_context(**ctx_args, base_url=BASE, extra_http_headers={'X-Forwarded-For': ip.rsplit('.', 1)[0] + '.' + str(int(ip.rsplit('.', 1)[1]) + 1)})
    vend, cust = f'bell-v-{label}-{STAMP}@example.test', f'bell-c-{label}-{STAMP}@example.test'
    account(vctx.request, 'vendor', f'Bell Vendor {label}', vend, 'ikeja')
    account(cctx.request, 'individual', f'Bell Customer {label}', cust, 'yaba')
    prod = ok(vctx.request.post('/api/vendor/products', data={'category': 'panel', 'name': f'Bell panel {label}', 'rating': 550, 'systemVoltage': None, 'price': 100000, 'inStock': True, 'status': 'active'}), 'product')['product']['id']

    vp = vctx.new_page(); vp.on('pageerror', lambda e: problems.append(f'{label} vendor page error: {e}'))
    vp.goto('/app/orders'); vp.wait_for_load_state('networkidle')
    bell = vp.locator('.bell-btn')
    expect(bell).to_be_visible(); expect(bell).to_have_attribute('aria-label', 'Notifications')
    assert vp.locator('.toast').count() == 0
    print(f'  ✓ [{label}] vendor is on Orders; bell is quiet')

    cp = cctx.new_page(); cp.on('pageerror', lambda e: problems.append(f'{label} customer page error: {e}'))
    cp.goto('/app'); cp.wait_for_load_state('networkidle')

    # the customer pays (simulated Paystack)
    co = ok(cctx.request.post('/api/checkout', data={'items': [{'kind': 'product', 'id': prod, 'qty': 1}], 'termsVersion': '2026-12-20'}, headers={'Idempotency-Key': f'bell-{label}-{STAMP}'}), 'checkout')
    ref, payref = co['order']['ref'], co['payment']['reference']
    ok(cctx.request.post('/api/checkout/mock-pay', data={'reference': payref}), 'mock pay')
    t0 = time.time()

    # the vendor sees it without touching anything
    vp.wait_for_selector('.toast', timeout=40000)
    took = time.time() - t0
    toast = vp.locator('.toast').first
    expect(toast).to_contain_text('You have a new paid order'); expect(toast).to_contain_text(ref)
    expect(bell).to_have_attribute('aria-label', 'Notifications, 1 unread')
    expect(vp.locator('.bell-count')).to_have_text('1')
    assert vp.title().startswith('(1) '), vp.title()
    vp.wait_for_selector(f'text={ref}', timeout=8000)
    print(f'  ✓ [{label}] after payment the vendor got the pop-up in {took:.0f}s, bell count 1, tab title "{vp.title()[:30]}…", and the order appeared on the page by itself')
    vp.screenshot(path=f'{SHOTS}/{label}-vendor-toast.png')
    if label == 'mobile':
        w = vp.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        assert w <= 0, f'page is {w}px too wide on a phone'

    # open the bell, read it
    bell.click(); expect(vp.locator('.bell-panel')).to_be_visible()
    expect(vp.locator('.bell-item.is-unread').first).to_contain_text('You have a new paid order')
    vp.screenshot(path=f'{SHOTS}/{label}-vendor-bell.png')
    vp.locator('.bell-item.is-unread').first.click()
    vp.wait_for_url(re.compile('/app/orders$')); expect(bell).to_have_attribute('aria-label', 'Notifications')
    assert not vp.title().startswith('(')
    print(f'  ✓ [{label}] clicking the alert opens Orders and clears the count and the tab title')

    # the vendor accepts; the customer is alerted on their own page
    vo = [o for o in ok(vctx.request.get('/api/vendor/orders'), 'vendor orders')['orders'] if o['ref'] == ref][0]
    ok(vctx.request.post(f"/api/vendor/orders/{vo['id']}/accept", data={}), 'accept')
    cp.wait_for_selector('.toast:has-text("Your order has been accepted")', timeout=40000)  # (the earlier "Payment confirmed" pop-up may still be showing)
    expect(cp.locator('.bell-btn')).to_have_attribute('aria-label', 'Notifications, 2 unread')  # payment confirmed + accepted
    cp.screenshot(path=f'{SHOTS}/{label}-customer-toast.png')
    cp.locator('.bell-btn').click(); cp.get_by_role('link', name='See all').click()
    cp.wait_for_url(re.compile('/app/notifications')); expect(cp.locator('.notif-row')).to_have_count(2)
    cp.get_by_role('button', name='Mark all read').first.click()
    expect(cp.locator('.bell-btn')).to_have_attribute('aria-label', 'Notifications')
    cp.reload(); cp.wait_for_load_state('networkidle')
    expect(cp.locator('.bell-btn')).to_have_attribute('aria-label', 'Notifications')  # read state is saved on the server
    cp.screenshot(path=f'{SHOTS}/{label}-customer-page.png')
    print(f'  ✓ [{label}] customer got "Your order has been accepted" as a pop-up; the Notifications page lists both; Mark all read survives a reload')

    # a different person on the same browser does not inherit the bell: log out the customer, count resets
    cp.get_by_role('button', name='Log out').first.click() if cp.get_by_role('button', name='Log out').count() else None
    b.close()

with sync_playwright() as p:
    for label, args, ip in [('desktop', {'viewport': {'width': 1280, 'height': 800}}, f'10.88.{STAMP % 250}.10'),
                            ('mobile', {**p.devices['iPhone 13']}, f'10.89.{STAMP % 250}.10')]:
        try: run(p, label, args, ip)
        except Exception as e:
            problems.append(f'{label}: {type(e).__name__}: {str(e)[:400]}'); print(f'  ✗ [{label}] {e}')
if problems:
    print('\nPROBLEMS:'); [print(' -', x) for x in problems]; sys.exit(1)
print('\nThe bell and pop-ups work on desktop and phone.')
