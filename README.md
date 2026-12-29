# लेखापरीक्षण कक्ष — स्थानिक निधी लेखापरीक्षा

स्थानिक स्वराज्य संस्थांच्या (ग्रामपंचायत, पंचायत समिती, जिल्हा परिषद, नगरपंचायत, नगरपरिषद) लेखापरीक्षणासाठी claude.ai
वरील एक पान व त्यामागील काम (Claude Code worker). लेखापरीक्षक पानावर कागदपत्रे (निविदा, अंदाजपत्रक, मोजमाप पुस्तिका,
देयके, नोंदवह्या इत्यादी) जोडतात; worker प्रत्येक पान वाचून लेखासंहिता, अधिनियम व शासन निर्णयांच्या
(`library/` मधील मूळ PDF) आधारे तपासणी करतो आणि लेखापरीक्षा आक्षेपांची Word फाइल (हवे असल्यास तपासणी नोंद Excel /
PDF) त्याच प्रकरणात परत ठेवतो. प्रत्येक तरतूद स्रोत व पीडीएफ पृष्ठासह जशीच्या तशी; स्वतःचा अंदाज नाही.

**आवश्यक:** claude.ai चे Pro (किंवा त्यावरील) खाते — Claude Code व scheduled tasks Free खात्यावर नाहीत.
**सुरुवात:** docs/SETUP.md मधील एकच संदेश Claude Code session मध्ये पेस्ट करावा.

## फोल्डर रचना
| फोल्डर / फाइल | काय आहे |
|---|---|
| `audit-app/` | पानाचा React कोड (`npm run build:artifact` -> `dist-artifact/index.html`); डेटा करार `AUDIT_CONTRACT.md` |
| `library/sthanik_nidhi_lekhapariksha/` | संदर्भ ग्रंथालय (272 PDF + INDEX.tsv): 01 अधिनियम-नियम-संहिता, 02 शासन निर्णय, 03 लेखापरीक्षा अहवाल, 04 मार्गदर्शक साहित्य |
| `docs/WORKER.md` | पानावरील काम करण्याची संपूर्ण पद्धत (worker procedure) |
| `docs/SETUP.md` | पहिल्यांदा सेटअप व पान पुन्हा प्रकाशित करणे |
| `tools/work_rules/audit.md` | लेखापरीक्षण पद्धत: आक्षेपाचा नमुना, तपासणी सूची, स्रोत, भाषा |
| `tools/work_rules/office.md` | आउटपुट फाइलचे नियम (आकडे, Excel, Word, फॉन्ट) |
| `tools/` | आक्षेप Word बिल्डर व worker ची साधने (खाली) |
| `samples/audit/` | आक्षेप spec चा नमुना |
| `fonts/`, `tools/tessdata/` | Sakal Marathi फॉन्ट (OFL) व मराठी OCR डेटा |
| `config/page.json` | पानाची लिंक (सेटअप लिहितो) |
| `cases/` | प्रत्येक कामाची नोंद व आउटपुट फाइल्स (worker commit करतो) |

## English summary
Audit Desk for the Maharashtra Local Fund Audit: a claude.ai artifact page (audit-app/) where an auditor uploads a local
body's documents, and a Claude Code scheduled task (docs/WORKER.md) that audits them against the reference library
(library/) and writes the audit objections back to the page. Requires a claude.ai Pro (or higher) plan. Setup:
docs/SETUP.md (one message to paste into a Claude Code session on this repository).

Tools: `build_audit_objections.py` (objections .docx from a JSON spec), `prep_pages.py` (page images + OCR),
`office_fonts.py` / `office_check.py` / `clean_meta.py` / `font_rule.py` / `ai_words.py` (fonts, metadata, output
checks), `desk_publish.py` / `desk_sync.py` / `desk_chunks.py` (upload plan and case_files rows for the page),
`desk_archive.py` (repo archive and restore of page files), `audit_io.py` (input helpers), `marathi_digits.py`
(optional Devanagari digits).

Checks: `cd audit-app && npm ci && npm run typecheck && npm run build:artifact && node src/lib/artifact/selftest.mjs &&
python3 test/audit_e2e.py /tmp/shots`; `python3 tools/build_audit_objections.py samples/audit/sample_spec.json /tmp/x.docx`.
