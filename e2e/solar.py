"""SOLAR COMPANY: its own sign-up card and one combined dashboard (sell + install + monthly plans); vendors can only sell and lease.
   Run:  DB_NAME=<db> python3 e2e/solar.py <api-log-file> <screenshots-dir>
   Needs the API on :4000 (TRUST_PROXY=1, CLIENT_ORIGIN=http://localhost:4173) and the built client on :4173."""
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

def account(req, role, name, email):
    ok(req.post('/api/auth/register', data={'role': role, 'fullName': name, 'email': email, 'phone': '08031234567', 'password': PW,
        'address': {'line': '12 Test Street', 'state': 'lagos', 'areaId': 'ikeja'}, **({'companyName': name + ' Ltd'} if role != 'individual' else {}), **({'vendorType': 'company'} if role == 'vendor' else {})}), 'register ' + role)
    ok(req.post('/api/auth/verify-otp', data={'email': email, 'role': role, 'code': code_for(email)}), 'verify ' + role)
    if role in ('vendor', 'solar_company'):
        os.system(f"""mysql {DBN} -e "UPDATE vendor_profiles vp JOIN users u ON u.id = vp.user_id SET vp.verification_status = 'verified', vp.verified_at = UTC_TIMESTAMP() WHERE u.email = '{email}'" """)
    if role == 'solar_company':
        os.system(f"""mysql {DBN} -e "UPDATE installer_profiles ip JOIN users u ON u.id = ip.user_id SET ip.verification_status = 'verified' WHERE u.email = '{email}'" """)

def run(p, label, ctx_args, ip):
    b = p.chromium.launch()
    mobile = 'is_mobile' in ctx_args or 'Mobile' in str(ctx_args.get('user_agent', ''))
    sctx = b.new_context(**ctx_args, base_url=BASE, extra_http_headers={'X-Forwarded-For': ip})
    vctx = b.new_context(**ctx_args, base_url=BASE, extra_http_headers={'X-Forwarded-For': ip.rsplit('.', 1)[0] + '.' + str(int(ip.rsplit('.', 1)[1]) + 1)})
    solar, vend = f'sc-{label}-{STAMP}@example.test', f'sv-{label}-{STAMP}@example.test'

    # the sign-up page offers a Solar company card and explains the one review
    pg = sctx.new_page(); pg.on('pageerror', lambda e: problems.append(f'{label} page error: {e}'))
    pg.goto('/signup'); pg.wait_for_load_state('networkidle')
    expect(pg.get_by_text('Solar company', exact=True).first).to_be_visible()
    pg.get_by_role('radio', name=re.compile('^Solar company')).check(force=True)
    expect(pg.get_by_text(re.compile('Our team reviews them once, and approves you to sell and to take install jobs'))).to_be_visible()
    expect(pg.get_by_text('Company name', exact=True)).to_be_visible()
    assert pg.get_by_text('What kind of vendor?').count() == 0, 'no vendor-type choice for a solar company'
    pg.screenshot(path=f'{SHOTS}/{label}-signup.png')
    assert pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'no sideways scrolling on sign-up'
    print(f'  ✓ [{label}] sign-up has a Solar company card with its own notes')

    account(sctx.request, 'solar_company', f'Sun Works {label}', solar)
    account(vctx.request, 'vendor', f'Just Seller {label}', vend)

    # the solar company's one dashboard
    pg.goto('/app'); pg.wait_for_load_state('networkidle')
    expect(pg.get_by_role('heading', name='Solar company dashboard')).to_be_visible(timeout=20000)
    expect(pg.get_by_text('Verified solar company')).to_be_visible()
    for t in ['Products listed', 'Installs in progress', 'Monthly plans running', 'Supply switched off', 'Recovery due']:
        expect(pg.get_by_text(t, exact=True)).to_be_visible()
    expect(pg.get_by_text(re.compile('renting or energy as a service'))).to_be_visible()
    pg.screenshot(path=f'{SHOTS}/{label}-solar-home.png')
    assert pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'no sideways scrolling on the solar dashboard'
    if not mobile:
        for t in ['Monthly plans', 'Installation jobs', 'Repair jobs', 'Install work profile', 'Products', 'Requests']:
            expect(pg.get_by_role('link', name=t, exact=True).first).to_be_visible()
    print(f'  ✓ [{label}] solar company dashboard shows selling, installs and monthly plans together')

    # its pages work: install jobs, plans, and the deal form offers rent and energy as a service
    pg.goto('/app/installer-jobs'); pg.wait_for_load_state('networkidle')
    expect(pg.get_by_role('heading', name='Installation jobs').first).to_be_visible(); expect(pg.get_by_text('Solar company · install side')).to_be_visible(); expect(pg.locator('[role=alert]')).to_have_count(0)
    pg.goto('/app/lease-plans'); pg.wait_for_load_state('networkidle'); expect(pg.get_by_role('heading', name='Plans', exact=True)).to_be_visible()
    pg.goto('/app/deals'); pg.wait_for_load_state('networkidle'); pg.get_by_role('button', name=re.compile('Build (a|your first) deal')).first.click()
    expect(pg.get_by_label('Rent', exact=True)).to_be_visible()
    expect(pg.get_by_text(re.compile('Rent is offered by solar companies'))).to_have_count(0)
    pg.screenshot(path=f'{SHOTS}/{label}-solar-deal.png')
    print(f'  ✓ [{label}] solar company can offer rent in the deal form; install jobs and plans pages open')

    # a plain vendor only sells and leases, and is not shown installs
    vp = vctx.new_page(); vp.on('pageerror', lambda e: problems.append(f'{label} vendor page error: {e}'))
    vp.goto('/app'); vp.wait_for_load_state('networkidle')
    expect(vp.get_by_role('heading', name='Vendor dashboard')).to_be_visible(timeout=20000)
    expect(vp.get_by_text('Installs in progress')).to_have_count(0)
    vp.goto('/app/installer-jobs'); vp.wait_for_load_state('networkidle')
    expect(vp).to_have_url(re.compile(r'/app$'))
    vp.goto('/app/deals'); vp.wait_for_load_state('networkidle'); vp.get_by_role('button', name=re.compile('Build (a|your first) deal')).first.click()
    expect(vp.get_by_text(re.compile('Rent is offered by solar companies'))).to_be_visible()
    expect(vp.get_by_text(re.compile('Energy as a service is offered by solar companies'))).to_be_visible()
    vp.screenshot(path=f'{SHOTS}/{label}-vendor-deal.png')
    print(f'  ✓ [{label}] a plain vendor sees no installs, and rent and energy as a service are explained as solar-company only')
    b.close()

with sync_playwright() as p:
    for label, args, ip in [('desktop', {'viewport': {'width': 1280, 'height': 800}}, f'10.120.{STAMP % 250}.10'), ('mobile', {**p.devices['iPhone 13']}, f'10.121.{STAMP % 250}.10')]:
        try: run(p, label, args, ip)
        except Exception as e:
            problems.append(f'{label}: {type(e).__name__}: {str(e)[:500]}'); print(f'  ✗ [{label}] {e}')
if problems:
    print('\nPROBLEMS:'); [print(' -', x) for x in problems]; sys.exit(1)
print('\nSolar company and vendor dashboards work on desktop and phone.')
