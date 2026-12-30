"""Playwright check of संदर्भ साहित्य (python3 test/reference_e2e.py <screenshot dir> d|m, after npm run build:artifact)."""
import os, sys, tempfile
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'preview_e2e.py'), encoding='utf-8').read()
exec(src[:src.index("    pg.goto(BASE + '#/new')")] + '''
    d = tempfile.mkdtemp()
    big, small = os.path.join(d, 'तपासणी सूची जि.प.pdf'), os.path.join(d, 'शासन निर्णय 2019.pdf')
    open(big, 'wb').write(XREF + os.urandom(1024) * 1024 * 40)   # over 32 MiB: stored in parts
    open(small, 'wb').write(XREF)
    import zipfile
    zp, broken = os.path.join(d, 'जि.प. विभागनिहाय GR.zip'), os.path.join(d, 'खराब.zip')
    with zipfile.ZipFile(zp, 'w') as z:
        for i in range(130):   # 260 MB, as large as the auditor's own
            z.writestr(f'विभाग {i % 12}/GR {i}.pdf', os.urandom(1024) * 2048)
    open(broken, 'wb').write(b'PK' + b'0' * 5000)
    pg.goto(BASE + '#/')
    pg.get_by_role('link', name='संदर्भ साहित्य').locator('visible=true').first.click()
    pg.get_by_role('heading', name='संदर्भ साहित्य', exact=True).wait_for()
    pg.get_by_text('अजून संदर्भ साहित्य अपलोड केलेले नाही').wait_for()
    pg.get_by_label('साहित्याचा प्रकार').select_option(label='तपासणी सूची')
    pg.get_by_label('कोणत्या संस्थेसाठी').select_option(label='जिल्हा परिषद')
    pg.locator('input[type=file]').first.set_input_files([big, small])
    shot('ref-1')
    pg.get_by_role('button', name='अपलोड करा', exact=True).click()
    pg.get_by_role('heading', name='अपलोड केलेले साहित्य (2)').wait_for(timeout=30000)
    pg.wait_for_timeout(300); shot('ref-2')
    st = dump()
    rows = [v for k, v in st.items() if k.startswith('ref_files/')]
    check('stored', sorted((r['kind'], r['body_type'], bool(r['asset_id']), len(r['asset_parts'] or []) > 9) for r in rows) == [('checklist', 'zp', False, True), ('checklist', 'zp', True, False)], str(rows)[:300])
    check('no case, no run', not [k for k in st if k.startswith(('runs/', 'cases/'))])
    pg.locator('input[type=file]').first.set_input_files([small])
    pg.get_by_role('button', name='अपलोड करा', exact=True).click()
    pg.get_by_text('1 फाइल्स आधीच असल्याने').wait_for()
    pg.get_by_role('button', name='पेजवरून काढा — शासन निर्णय 2019.pdf').click()
    pg.get_by_role('dialog').get_by_role('button', name='काढा', exact=True).click()
    pg.get_by_role('heading', name='अपलोड केलेले साहित्य (1)').wait_for()
    pg.locator('input[type=file]').first.set_input_files([broken, zp])
    pg.get_by_role('button', name='अपलोड करा', exact=True).click()
    pg.get_by_text('ZIP मध्ये 130 फाइल्स').wait_for(timeout=60000)
    pg.get_by_text('1 फाइल्स अपलोड झाल्या नाहीत').wait_for()
    pg.wait_for_timeout(300); shot('ref-3')
    n = pg.evaluate("""async () => { const s = window.__mock.store, r = [...s.values()].find(v => v.zip_files); let n = 0;
      for (const id of r.asset_parts) n += atob(await window.__mock.blobs.get(id).blob.text()).length; return [n, r.size_bytes] }""")
    check('the ZIP is stored whole', n[0] == n[1] == os.path.getsize(zp), str(n))
    check('no horizontal scroll', hs())
    check('no console errors', not errors, str(errors)[:300])
    b.close()
print('OK' if not bad else 'FAILED')
sys.exit(bool(bad))
''')
