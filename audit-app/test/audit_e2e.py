"""Playwright check of the लेखापरीक्षण कक्ष artifact build with a mocked window.claude (test/mock-claude.js).

Run from audit-app/ after `npm run build:artifact`:
    python3 test/audit_e2e.py <screenshot dir>
Desktop 1300 px and phone 390 px: no console errors, no horizontal scroll; an audit case with 2 uploaded files queues a
run (runs doc queued + dispatched, fire_trigger called with meta/config.trigger_id); a mocked worker result is shown.
"""
import functools
import http.server
import json
import os
import sys
import threading

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, '..', 'dist-artifact')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'shots')
os.makedirs(OUT, exist_ok=True)
MOCK = open(os.path.join(HERE, 'mock-claude.js'), encoding='utf-8').read()
PDF = b'%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n'
PNG = bytes.fromhex('89504e470d0a1a0a0000000d4948445200000001000000010806000000'
                    '1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=DIST))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_address[1]}/'

results = []


def check(name, ok, detail=''):
    results.append((name, bool(ok), detail))
    print(('PASS ' if ok else 'FAIL ') + name + (f' — {detail}' if detail else ''))


def no_hscroll(page):
    return page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1')


def run(p, label, width, height):
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': width, 'height': height}, device_scale_factor=1)
    ctx.add_init_script(MOCK)
    page = ctx.new_page()
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE)
    page.get_by_role('heading', name='लेखापरीक्षण कक्ष').wait_for(timeout=20000)
    page.wait_for_timeout(500)
    check(f'{label}: list page, no horizontal scroll', no_hscroll(page))
    page.screenshot(path=os.path.join(OUT, f'{label}-1-list.png'), full_page=True)

    page.goto(BASE + '#/new')  # same document (hash change), store kept
    page.get_by_role('heading', name='नवीन लेखापरीक्षण प्रकरण').first.wait_for()
    page.get_by_label('संस्था प्रकार', exact=True).select_option('gp')
    page.get_by_label('संस्थेचे नाव', exact=True).fill('शिरजगाव')
    page.get_by_label('तालुका', exact=True).fill('चांदूर बाजार')
    page.get_by_label('जिल्हा', exact=True).fill('अमरावती')
    page.get_by_label('वित्तीय वर्ष', exact=True).select_option('2024-25')
    page.get_by_label('विकास कामे (बांधकाम)', exact=True).check()
    page.get_by_label('निविदा व खरेदी', exact=True).check()
    page.locator('input[type=file]').first.set_input_files([
        {'name': 'मोजमाप_पुस्तिका.pdf', 'mimeType': 'application/pdf', 'buffer': PDF},
        {'name': 'पूर्णत्व_प्रमाणपत्र.png', 'mimeType': 'image/png', 'buffer': PNG},
    ])
    page.wait_for_timeout(300)
    check(f'{label}: new-case form, no horizontal scroll', no_hscroll(page))
    page.screenshot(path=os.path.join(OUT, f'{label}-2-new.png'), full_page=True)
    page.get_by_role('button', name='लेखापरीक्षण सुरू करा').click()
    page.wait_for_url('**/#/office/*', timeout=20000)
    page.get_by_text('प्रकरणाचा तपशील').wait_for()
    page.wait_for_timeout(800)

    st = page.evaluate('window.__mock.dump()')
    calls = page.evaluate('window.__mock.mcpCalls')
    cases = [v for k, v in st.items() if k.startswith('cases/')]
    runs = [v for k, v in st.items() if k.startswith('runs/')]
    files = [v for k, v in st.items() if k.startswith('case_files/')]
    c = cases[0] if cases else {}
    check(f'{label}: one audit case', len(cases) == 1 and c.get('work_type') == 'office' and c.get('desk') == 'gp'
          and c.get('category') == 'ग्रामविकास' and c.get('office') == 'शिरजगाव', json.dumps(c, ensure_ascii=False)[:400])
    check(f'{label}: cases.audit', c.get('audit') == {'body_type': 'gp', 'vibhag': 'ग्रामविकास', 'body_name': 'शिरजगाव',
          'taluka': 'चांदूर बाजार', 'district': 'अमरावती', 'fy': '2024-25', 'topics': ['निविदा व खरेदी', 'विकास कामे (बांधकाम)'], 'upvibhag': [], 'hmm_no': '', 'hmm_date': ''})
    check(f'{label}: 2 uploaded files (extra_doc)', len(files) == 2 and all(f['kind'] == 'extra_doc' for f in files),
          ', '.join(f"{f['original_name']}:{f['storage_path']}" for f in files))
    r = runs[0] if runs else {}
    check(f'{label}: run queued + dispatched', len(runs) == 1 and r.get('state') == 'queued' and r.get('dispatched_at')
          and r.get('kind') == 'full' and r.get('outputs') == ['docx'], json.dumps({k: r.get(k) for k in ('state', 'kind', 'outputs', 'dispatched_at')}, ensure_ascii=False))
    check(f'{label}: instruction carries the audit details', (r.get('instructions') or '').startswith('लेखापरीक्षण प्रकरण: ग्रामविकास — ग्रामपंचायत: शिरजगाव'),
          (r.get('instructions') or '').split('\n')[0])
    check(f'{label}: fire_trigger with meta/config id', calls == [{'server': 'Claude Code Remote', 'tool': 'fire_trigger', 'input': {'trigger_id': 'trig_audit_test'}}], json.dumps(calls))
    check(f'{label}: stage तपासणी चालू', c.get('stage') == 'तपासणी चालू', c.get('stage'))
    check(f'{label}: detail page, no horizontal scroll', no_hscroll(page))
    page.screenshot(path=os.path.join(OUT, f'{label}-3-queued.png'), full_page=True)

    page.evaluate(f"window.__mock.finishRun({r.get('id')}, {c.get('id')})")
    page.get_by_text('लेखापरीक्षा_आक्षेप_शिरजगाव_2024-25.docx').first.wait_for(timeout=15000)
    page.wait_for_timeout(500)
    body = page.inner_text('body')
    check(f'{label}: result shown (Word label, stage alias)', 'लेखापरीक्षा_आक्षेप_शिरजगाव_2024-25.docx' in body and 'आक्षेप मसुदा तयार' in body)
    check(f'{label}: result page, no horizontal scroll', no_hscroll(page))
    page.screenshot(path=os.path.join(OUT, f'{label}-4-done.png'), full_page=True)
    page.get_by_role('link', name='← लेखापरीक्षण प्रकरणे').click()  # in-app (a reload would reset the mocked store)
    page.get_by_text('शिरजगाव ग्रामपंचायत', exact=False).first.wait_for()
    page.wait_for_timeout(300)
    check(f'{label}: list with the case, no horizontal scroll', no_hscroll(page))
    page.screenshot(path=os.path.join(OUT, f'{label}-5-list-with-case.png'), full_page=True)

    # type tabs (no year tabs: owner 30.12.2026); the microphone types the spoken Marathi words into the search
    types = page.get_by_role('group', name='संस्थेचे प्रकार')
    row = page.get_by_role('link', name='शिरजगाव ग्रामपंचायत')
    check(f'{label}: no year tabs', page.get_by_text('लेखापरीक्षण वर्ष', exact=True).count() == 0)
    types.get_by_role('button', name='जिल्हा परिषद').click()
    check(f'{label}: other type hides the case', row.count() == 0)
    types.get_by_role('button', name='सर्व').click()
    box, mic = page.get_by_label('प्रकरण शोधा'), page.get_by_role('button', name='बोलून टाईप करा')
    mic.click()
    page.get_by_text('ऐकत आहे').wait_for()
    page.screenshot(path=os.path.join(OUT, f'{label}-6-mic.png'), full_page=True)
    page.wait_for_function("document.getElementById('case-search').value === 'अमरावती 2024'")
    check(f'{label}: speech typed in mr-IN, case found', page.evaluate('window.__speech.lang') == 'mr-IN' and row.count() == 1)
    stop = page.get_by_role('button', name='ऐकणे थांबवा')
    page.wait_for_function('window.__speech.starts >= 3')  # the browser ended twice after a pause; listening went on
    page.wait_for_timeout(9000)
    check(f'{label}: still listening after a long pause, text kept', stop.count() == 1 and box.input_value() == 'अमरावती 2024')
    page.evaluate("window.__speech.say('शिरजगाव')")
    check(f'{label}: later words are added', box.input_value() == 'अमरावती 2024 शिरजगाव')
    stop.click()
    mic.wait_for()
    mic.click()
    page.wait_for_timeout(300)
    box.fill('x')
    check(f'{label}: typing by hand stops the listening', mic.count() == 1)
    page.evaluate("window.__speech.fail = 'not-allowed'")
    mic.click()
    page.get_by_text('माईक पुन्हा एकदा दाबावा').first.wait_for()
    mic.click()
    page.wait_for_function("document.getElementById('case-search').value === 'शिरजगाव'")
    page.wait_for_timeout(1000)
    check(f'{label}: dictation goes on after a phrase', stop.count() == 1)
    stop.click()
    check(f'{label}: dictation takes over when speech is refused', page.evaluate('window.__dictLang') == 'mr' and row.count() == 1)
    box.fill('Amravati')
    check(f'{label}: district found in English too', row.count() == 1)
    check(f'{label}: filters, no horizontal scroll', no_hscroll(page))
    check(f'{label}: no console errors', not errors, ' | '.join(errors)[:600])
    b.close()


with sync_playwright() as p:
    run(p, 'desktop', 1300, 900)
    run(p, 'phone', 390, 844)
srv.shutdown()
bad = [r for r in results if not r[1]]
print(f'{len(results) - len(bad)}/{len(results)} passed')
sys.exit(1 if bad else 0)
