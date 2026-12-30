"""Playwright check of the case workspace (preview, objections list, "येथे बदल हवा", versions, checks, documents, edit).

    python3 test/preview_e2e.py <screenshot dir> d|m      (after npm run build:artifact)
The Word files are made by tools/build_audit_objections.py from samples/audit/sample_spec.json."""
import base64, functools, http.server, io, json, os, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
OUT, MODE = sys.argv[1], sys.argv[2]
MOCK = open(os.path.join(HERE, 'mock-claude.js'), encoding='utf-8').read()
PNG = bytes.fromhex('89504e470d0a1a0a0000000d4948445200000001000000010806000000'
                    '1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082')
XREF = b'%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 400]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n'
bad = []


def check(name, ok, detail=''):
    print(('PASS ' if ok else 'FAIL ') + name + (f' — {detail}' if detail and not ok else ''))
    if not ok:
        bad.append(name)


def docx(change=None):
    spec = json.load(open(os.path.join(ROOT, 'samples/audit/sample_spec.json'), encoding='utf-8'))
    if change:
        change(spec)
    with tempfile.TemporaryDirectory() as d:
        json.dump(spec, open(f'{d}/s.json', 'w'))
        subprocess.run(['python3', os.path.join(ROOT, 'tools/build_audit_objections.py'), f'{d}/s.json', f'{d}/o.docx'], check=True, stdout=subprocess.DEVNULL)
        return base64.b64encode(open(f'{d}/o.docx', 'rb').read()).decode()


def edit2(s):
    s['objections'][1]['abhipray'][0] = s['objections'][1]['abhipray'][0].replace('आढळून आला नाही', 'उपलब्ध नाही')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(HERE, '..', 'dist-artifact')))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_address[1]}/'
phone = MODE == 'm'
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844} if phone else {'width': 1440, 'height': 900})
    pg.set_default_timeout(10000)
    pg.add_init_script(MOCK)
    pg.route('https://cdn.jsdelivr.net/npm/pdfjs-dist@*/**', lambda r: r.fulfill(path=os.path.join(HERE, '../node_modules/pdfjs-dist/build/pdf.worker.min.mjs'), content_type='text/javascript', headers={'Access-Control-Allow-Origin': '*'}))
    errors = []
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    hs = lambda: pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    shot = lambda n: pg.screenshot(path=f'{OUT}/pv-{MODE}-{n}.png')
    dump = lambda: pg.evaluate('window.__mock.dump()')
    pg.goto(BASE + '#/new')
    pg.get_by_label('संस्थेचे नाव', exact=True).fill('शिरजगाव')
    pg.get_by_label('अर्ध समास क्र.', exact=True).fill('9')
    pg.get_by_label('अर्ध समास दिनांक', exact=True).fill('2026-12-26')
    pg.locator('input[type=file]').first.set_input_files([{'name': 'मान्यता.pdf', 'mimeType': 'application/pdf', 'buffer': XREF}, {'name': 'फोटो.png', 'mimeType': 'image/png', 'buffer': PNG}])
    pg.get_by_role('button', name='लेखापरीक्षण सुरू करा').click()
    pg.wait_for_url('**/#/office/*')
    pg.get_by_role('heading', name='कामाची स्थिती').wait_for()
    pg.wait_for_timeout(500)
    st = dump(); run = [v for k, v in st.items() if k.startswith('runs/')][0]; cid = run['case_id']
    check('run carries the codes', run.get('audit_codes') == {'lekhaparikshak': '', 'audit_karyalay': '', 'hmm_no': '9', 'hmm_date': '26/12/2026'}, str(run.get('audit_codes')))
    shot('0-running')
    warns = ['पडताळणी अपूर्ण — मान्यता आदेश नाही', 'पडताळणी अपूर्ण — प्रमाणक नाही']
    pg.evaluate('a => window.__mock.finishRun(...a)', [run['id'], cid, docx(), warns])
    pg.locator('[data-testid=docx] table').first.wait_for()
    pg.wait_for_timeout(400)
    check('preview opens by itself, no horizontal page scroll', hs())
    check('finished: status box gone, summary once', pg.get_by_role('heading', name='कामाची स्थिती').count() == 0 and pg.locator('body').inner_text().count('2 कागदपत्रे तपासली') <= 1)
    shot('1-ready')
    lst = pg.get_by_role('button', name='आक्षेपांची सूची (2)')
    lst.wait_for()
    if lst.get_attribute('aria-expanded') == 'false':
        lst.click()
    pg.get_by_role('button', name='2. निविदा न मागविता').click()
    pg.wait_for_timeout(200)
    top = pg.evaluate("""() => {const h=document.querySelector('[data-testid=docx]');const t=[...h.querySelectorAll('table')].filter(x=>!x.parentElement.closest('table'))[6];return t.getBoundingClientRect().top-h.getBoundingClientRect().top}""")
    check('list jumps to objection 2', -2 < top < 40, str(top))
    # a click on point 1 of objection 1 picks that line only
    pt = pg.locator('[data-testid=docx] span', has_text='महाराष्ट्र').first
    pt.scroll_into_view_if_needed()
    pt.click()
    pg.get_by_role('button', name='येथे बदल हवा').wait_for()
    shot('2-picked')
    pg.get_by_role('button', name='येथे बदल हवा').click()
    box = pg.locator('textarea[aria-label="बदलाचा संदेश"]')
    pg.wait_for_timeout(200)
    v = box.input_value()
    check('passage in the chat', v.startswith('आक्षेप क्र. 1, मजकूर “1. महाराष्ट्र') and v.endswith('…”: '), v)
    check('caret in the box', pg.evaluate("document.activeElement.getAttribute('aria-label')") == 'बदलाचा संदेश')
    pg.get_by_role('button', name='बोलून टाईप करा — बदलाचा संदेश').click()
    pg.evaluate("window.__speech.say('येथे ४ रो ३ कॉलमचा टेबल काढावा')")
    check('spoken change follows the passage', box.input_value() == v.rstrip() + ' येथे 4 रो 3 कॉलमचा टेबल काढावा', box.input_value()[-60:])
    pg.get_by_text('ऐकत आहे').wait_for()
    shot('3a-mic')
    pg.get_by_role('button', name='बोलणे थांबवा — बदलाचा संदेश').click()
    pg.get_by_role('button', name='बोलून टाईप करा — बदलाचा संदेश').wait_for()
    box.press('End')
    pg.keyboard.type(' वाक्य लहान करावे')
    shot('3-chat')
    if phone:
        pg.get_by_role('tab', name='फाइल').click()
        check('phone: the typed message is kept', pg.locator('textarea').first.input_value().endswith('लहान करावे'))
        pg.get_by_role('tab', name='AI सहाय्यक').click()
    pg.get_by_role('button', name='कृपया पाठवावे').click()
    pg.get_by_role('heading', name='कामाची स्थिती').wait_for()
    r2 = max((v for k, v in dump().items() if k.startswith('runs/')), key=lambda r: r['id'])
    check('chat run names the file and passage', r2['instructions'].startswith('बदल करायच्या फाइल्स: लेखापरीक्षा_आक्षेप') and 'मजकूर “' in r2['instructions'], r2['instructions'][:120])
    pg.evaluate('a => window.__mock.finishRun(...a)', [r2['id'], cid, docx(edit2), warns])
    if phone:
        pg.get_by_role('tab', name='फाइल').click()
    pg.get_by_label('आवृत्ती', exact=True).wait_for()
    pg.locator('[data-testid=docx]', has_text='उपलब्ध').wait_for()
    check('new version shown by itself', True)
    pg.get_by_role('button', name='काय बदलले').click()
    dlg = pg.get_by_role('dialog')
    dlg.locator('ins').nth(1).wait_for()
    check('comparison: one changed line, under objection 2', dlg.locator('li').count() == 1 and 'आक्षेप क्र. 2' in dlg.inner_text(), dlg.inner_text()[:300])
    shot('4-compare')
    dlg.get_by_label('बंद करा').click()
    pg.get_by_label('आवृत्ती', exact=True).select_option(index=1)
    pg.get_by_text('ही जुनी आवृत्ती आहे.').wait_for()
    check('old version: no change request from it', pg.get_by_role('button', name='मध्ये बदल हवा').count() == 0)
    pg.get_by_role('button', name='नवी आवृत्ती पाहा').click()
    if not phone:
        pg.get_by_role('button', name='मोठे करा').click(); pg.wait_for_timeout(200); shot('5-wide'); pg.keyboard.press('Escape')
        pg.get_by_role('button', name='मोठे करा').wait_for()
    pg.get_by_role('tab', name='तपासण्याचे मुद्दे (2)').click()
    pg.get_by_role('checkbox', name=warns[0]).check()
    pg.get_by_role('tab', name='तपासण्याचे मुद्दे (1)').wait_for()
    check('tick stored', dump()[f"runs/{r2['id']}"].get('warnings_checked') == [0])
    shot('6-checks')
    pg.get_by_role('tab', name='कागदपत्रे (2)').click()
    pg.get_by_role('button', name='पाहा — फोटो.png').click()
    pg.get_by_role('img', name='फोटो.png').wait_for()
    pg.get_by_role('button', name='← यादी').click()
    pg.get_by_role('button', name='पाहा — मान्यता.pdf').click()
    pg.get_by_text('एकूण 1 पाने').wait_for()
    shot('7-pdf')
    # restart is behind "अधिक" and asks
    n = len([k for k in dump() if k.startswith('runs/')])
    pg.locator('summary', has_text='अधिक').click()
    pg.get_by_role('button', name='लेखापरीक्षण पुन्हा सुरू करा').click()
    pg.get_by_role('dialog').get_by_role('button', name='नको').click()
    check('restart asks; "नको" starts nothing', len([k for k in dump() if k.startswith('runs/')]) == n)
    pg.get_by_role('button', name='दुरुस्त करा').click()
    d = pg.get_by_role('dialog')
    check('no taluka / district fields', d.get_by_text('तालुका', exact=True).count() == 0)
    d.get_by_label('संस्था प्रकार', exact=True).select_option('gp')
    shot('8-edit')
    d.get_by_role('button', name='जतन करा').click()
    pg.get_by_role('heading', name='ग्रामपंचायत').first.wait_for()
    c = dump()[f'cases/{cid}']
    check('case facts corrected', c['desk'] == 'gp' and c['audit']['hmm_no'] == '9', str(c))
    check('no horizontal page scroll at the end', hs())
    pg.screenshot(path=f'{OUT}/pv-{MODE}-9-full.png', full_page=True)
    # a failed case: its button, the confirmation, gone from the list; the finished one stays
    pg.goto(BASE + '#/new')
    pg.get_by_label('संस्थेचे नाव', exact=True).fill('अयशस्वी गाव')
    pg.get_by_role('button', name='लेखापरीक्षण सुरू करा').click()
    pg.get_by_role('heading', name='अयशस्वी गाव').wait_for()
    pg.evaluate("""() => { const s = window.__mock.store; const [k, r] = [...s].filter(([k]) => k.startsWith('runs/')).sort((a, b) => b[1].id - a[1].id)[0];
      return window.claude.use('db').then(db => db.doc(k).set({ ...r, state: 'failed', step: 'फाइल उघडली नाही' })) }""")
    pg.get_by_role('button', name='प्रकरण काढा').wait_for()
    shot('a-failed')
    pg.get_by_role('link', name='← लेखापरीक्षण प्रकरणे').click()
    pg.get_by_role('button', name='अयशस्वी प्रकरणे काढा (1)').click()
    pg.get_by_role('button', name='कायमचे काढा').wait_for()
    shot('b-delete')
    check('list: no horizontal scroll', hs())
    pg.get_by_role('button', name='कायमचे काढा').click()
    pg.get_by_role('dialog').wait_for(state='detached')
    pg.wait_for_timeout(300)
    check('failed case gone, finished case kept', pg.get_by_role('link', name='अयशस्वी गाव').count() == 0 and pg.get_by_role('link', name='शिरजगाव').count() == 1)
    check('no console errors', not errors, ' | '.join(errors)[:600])
    b.close()
print('OK' if not bad else f'{len(bad)} FAILED')
sys.exit(1 if bad else 0)
