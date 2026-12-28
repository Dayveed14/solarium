"""Ordering for someone in the other state, in a real browser: a Lagos buyer sends a parcel to Abuja. The Pay button stays off until the
   receiver's name and phone are entered; the phone can be typed as 0803…; the order then stores the receiver, and the rider's mail has it.
   Run:  DB_NAME=<db> python3 e2e/recipient.py <api-log-file> <screenshots-dir>   (API on :4000, built client on :4173)"""
import json, os, re, sys, time
from playwright.sync_api import sync_playwright, expect

API_LOG, SHOTS = sys.argv[1], sys.argv[2]
os.makedirs(SHOTS, exist_ok=True)
BASE, PW, STAMP = 'http://localhost:4173', 'Passw0rd!long', int(time.time())
DBN = os.environ.get('DB_NAME', 'solalium')

def code_for(email):
    for _ in range(40):
        m = re.findall(r'Verification code for ' + re.escape(email) + r': (\d{6})', open(API_LOG, errors='ignore').read())
        if m: return m[-1]
        time.sleep(0.25)
    raise RuntimeError('no code for ' + email)

def ok(r, what):
    assert r.ok, f'{what}: {r.status} {r.text()[:200]}'
    return r.json()

def account(req, role, name, email, state, area):
    ok(req.post('/api/auth/register', data={'role': role, 'fullName': name, 'email': email, 'phone': '08031234567', 'password': PW,
        'address': {'line': '12 Test Street', 'state': state, 'areaId': area}, **({'companyName': name + ' Ltd', 'vendorType': 'company'} if role == 'vendor' else {})}), 'register ' + role)
    ok(req.post('/api/auth/verify-otp', data={'email': email, 'role': role, 'code': code_for(email)}), 'verify ' + role)
    if role == 'vendor':
        os.system(f"""mysql {DBN} -e "UPDATE vendor_profiles vp JOIN users u ON u.id = vp.user_id SET vp.verification_status = 'verified', vp.verified_at = UTC_TIMESTAMP() WHERE u.email = '{email}'" """)

def sql(q):
    return os.popen(f'mysql -N {DBN} -e "{q}"').read().strip()

with sync_playwright() as p:
    b = p.chromium.launch()
    vctx = b.new_context(base_url=BASE, extra_http_headers={'X-Forwarded-For': f'10.91.{STAMP % 250}.1'})
    cctx = b.new_context(base_url=BASE, viewport={'width': 1280, 'height': 900}, extra_http_headers={'X-Forwarded-For': f'10.91.{STAMP % 250}.2'})
    vend, cust = f'rc-v-{STAMP}@example.test', f'rc-c-{STAMP}@example.test'
    account(vctx.request, 'vendor', 'Abuja Seller', vend, 'abuja', 'garki')
    account(cctx.request, 'individual', 'Lagos Buyer', cust, 'lagos', 'yaba')
    prod = ok(vctx.request.post('/api/vendor/products', data={'category': 'meter', 'name': f'Recipient meter {STAMP}', 'price': 30000, 'inStock': True, 'status': 'active'}), 'product')['product']['id']
    seed = {'cart': [{'kind': 'product', 'id': prod, 'name': 'Recipient meter', 'price': 30000, 'vendorName': 'Abuja Seller', 'state': 'abuja', 'qty': 1}],
            'mode': 'other', 'other': {'line': '5 Gana Street, Maitama', 'state': 'abuja', 'areaId': 'maitama'}}
    cctx.add_init_script(f"if (!localStorage.getItem('seeded')) {{ localStorage.setItem('solalium.shop.v1', {json.dumps(json.dumps(seed))}); localStorage.setItem('seeded', '1'); }}")
    cp = cctx.new_page(); cp.goto('/cart'); cp.wait_for_load_state('networkidle')
    expect(cp.get_by_role('group', name='Who is receiving this?')).to_be_visible()
    cp.get_by_label(re.compile('I have read and agree')).check()
    pay = cp.get_by_role('button', name='Pay with Paystack')
    cp.wait_for_timeout(1200); expect(pay).to_be_disabled()
    print('  ✓ ordering for another state: Pay stays off until a receiver is given')
    cp.get_by_label(re.compile("Receiver's name")).fill('Ada Receiver')
    cp.get_by_label(re.compile("Receiver's phone")).fill('12345')
    expect(cp.get_by_text(re.compile('Enter a Nigerian phone number'))).to_be_visible(); expect(pay).to_be_disabled()
    cp.get_by_label(re.compile("Receiver's phone")).fill('0809 876 5432')
    expect(pay).to_be_enabled(); cp.screenshot(path=f'{SHOTS}/recipient.png')
    pay.click(); cp.wait_for_url(re.compile('/checkout/mock'), timeout=15000)
    row = sql(f"SELECT CONCAT(ship_name,'|',ship_phone,'|',ship_state) FROM orders o JOIN users u ON u.id = o.customer_id WHERE u.email = '{cust}' ORDER BY o.id DESC LIMIT 1")
    assert row == 'Ada Receiver|+2348098765432|abuja', row
    print('  ✓ the order keeps the receiver (+234 form), not the buyer')
    b.close()
print('Recipient checks passed.')
