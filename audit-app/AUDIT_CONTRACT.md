# लेखापरीक्षण कक्ष — data contract (delta over audit-app/src/lib/artifact/README.md)

audit-app is derived from the प्रस्ताव कक्ष app (dashboard-app, not part of this repository) and keeps the same artifact data layer: same collections, fields, ids
(page even / worker odd), file storage, run lifecycle and capabilities. Only what differs is listed here. The worker
path is the office-type case of docs/WORKER.md §3, so `tools/desk_publish.py` etc. work unchanged.

## Audit case = `cases` doc with `work_type: "office"`

| Audit field | Stored in | Values |
|---|---|---|
| संस्था प्रकार | `desk` (and `audit.body_type`) | `gp` ग्रामपंचायत, `ps` पंचायत समिती, `zp` जिल्हा परिषद, `npr` नगर परिषद (नगरपरिषद and नगरपंचायत together; old rows may hold `np`), `misc` संकीर्ण संस्था (any other body) |
| विभाग | `category` (and `audit.vibhag`) | `ग्रामविकास` (gp, ps, zp) / `नगरविकास` (npr) / `इतर` (misc) |
| संस्थेचे नाव | `office` (and `audit.body_name`) | text |
| तालुका, जिल्हा | `audit.taluka`, `audit.district` | text, may be "" |
| वित्तीय वर्ष | `audit.fy` | `YYYY-YY`, e.g. `2024-25` |
| लेखापरीक्षा विषय | `audit.topics` | subset, in this order: निविदा व खरेदी, विकास कामे (बांधकाम), नोंदवह्या व नमुने, वेतन देयके, निवृत्तिवेतन देयके, इतर देयके, जमा व वसुली, अनुदाने (वित्त आयोग इ.); `[]` = all |
| title | `subject` | `<नाव> <प्रकार>, ता. <तालुका>, जि. <जिल्हा> — वित्तीय वर्ष <fy>` |

`audit` (new field, plain JSON object):
`{body_type, vibhag, body_name, taluka, district, fy, topics: [], upvibhag: [], hmm_no, hmm_date (dd/mm/yyyy)}`. The page checks and cleans it (`api.ts cleanAudit`:
unknown keys / topics dropped, `vibhag` derived from `body_type`). No field is compulsory: "" = not given.

## Inputs and run
- Uploaded documents: `case_files` kind `extra_doc`; an optional objection format: kind `template`. The upload picker
  accepts pdf, jpg/jpeg, png, tif/tiff, docx, xlsx (storage as in README: PDF/JPEG/PNG ≤ 32 MiB = one asset, the rest
  base64 parts).
- Run: `runs` `kind: "full"`, `outputs` ⊆ `["docx", "xlsx", "pdf"]` (default `["docx"]`). `instructions` always start with
  the audit details, so a worker that reads only the run has them:
  ```
  लेखापरीक्षण प्रकरण: <विभाग> — <प्रकार>: <नाव>; तालुका: <..|____>; जिल्हा: <..|____>; वित्तीय वर्ष: <fy>
  लेखापरीक्षा विषय: <topics, comma-separated | सर्व>
  <the auditor's instruction, or the default: audit the attached documents by topic under the accounts codes, Acts and GRs and write objections>
  ```
- `runs.audit_codes` (written by the page when a run is asked) = `{lekhaparikshak, audit_karyalay, hmm_no, hmm_date}` from
  the auditor's profile (`members.auditor_code`, `office_code`) and `cases.audit`; "" = not given.
- `runs.warnings_checked` (page only) = indexes of `warnings` the auditor ticked as checked; the worker never writes it.
- The case page shows the newest `office_output` Word / PDF file as a preview beside the chat; a passage picked there comes
  as "आक्षेप क्र. <n>, मजकूर “…”: <what to change>".
- Deleted case (page only): `cases/<id>` = `{id, work_type, stage: "बंद", subject: "", deleted_at, …}`; its files and assets are gone, its runs ended.
  The worker never works a case with `deleted_at` and never reuses its number.
- Correction chat (OfficeChat): a later run on the same case, as for office tasks (newest `office_output` = input).
- The page fires `meta/config.trigger_id` (or `triggers[<viewer id>]`), unchanged — set it once the audit worker task exists.

## Stages (`cases.stage`)
`प्राप्त` → `तपासणी चालू` → `आक्षेप मसुदा तयार` → `वरिष्ठांकडे सादर` → `संस्थेस पाठवले` → `पूर्तता प्राप्त` → `अंतिम अहवाल` → `बंद`.
The page sets `तपासणी चालू` on a run's first firing. The auditor sets the later stages on the case page.
The README's own values are still accepted and shown as aliases: `अभ्यास चालू` = तपासणी चालू, `मसुदा तयार` = आक्षेप मसुदा
तयार. A worker should write `आक्षेप मसुदा तयार` after a done run. `मसुदा तयार` (the office-task default) also works.

## What the worker must write back (docs/WORKER.md §3.9)
- `case_files` kind `office_output`, one row per file. Name the Word objections file `लेखापरीक्षा_आक्षेप_<संस्था>_<fy>.docx`.
  An optional check-note file has `तपासणी` in its name, e.g. `तपासणी_नोंद_<संस्था>_<fy>.docx`. The page labels the files
  "लेखापरीक्षा आक्षेप (Word)" and "तपासणी नोंद". If the same name comes again, it is the next `version`.
- `runs`: steps `फाइल्स वाचत आहे` → `माहिती जुळवत आहे` → `फाइल तयार करत आहे` → `तपासणी चालू`, then `state: "done"` with
  `finished_at`. The page shows `summary` (≤ 2000 chars, Marathi) as "तपासणी नोंद". Also set `warnings`
  ("पडताळणी अपूर्ण — …"), `letter_needed: null`, `essential_points: []`, `grs_attached: []`, `grs_missing: []`. Use
  `failed` only when nothing was produced, with the reason in `step`.
- `cases`: `stage` `आक्षेप मसुदा तयार`, `updated_at`, plus activity rows `stage_changed` {from, to} and `run_done` / `run_failed`.

## उपविभाग (29.12.2026)
`audit.upvibhag` (string[]; only for body types zp / ps, else []) = the selected sub-departments from AUDIT_UPVIBHAG:
सामान्य प्रशासन, ग्रामपंचायत, शिक्षण, बांधकाम, लघुपाटबंधारे, ग्रामीण पाणीपुरवठा, आरोग्य, कृषी, पशुसंवर्धन, समाजकल्याण,
महिला व बालकल्याण, एकात्मिक बालविकास, वित्त (PS: 13); ZP: महिला व बालकल्याण व एकात्मिक बालविकास = one विभाग (12) (headings of the LFA 51st PRI review report 2021-22, contents pp. 4-5).
[] = all. The run instruction carries a third line "उपविभाग: …". The worker groups objections by उपविभाग for a ZP / PS.

## Reference documents (संदर्भ साहित्य, page /reference)
`ref_files/<id>` = `{id, kind, body_type, original_name, size_bytes, content_type, asset_id | asset_parts, storage_path, uploaded_by,
created_at, library_path, note, zip_files}`. `kind`: `gr`, `act`, `code`, `checklist`, `other`; `body_type`: an AUDIT_BODY_TYPES id or "" = all bodies.
Bytes are stored as for case_files (one asset, or base64 text parts of 3 MB in order). No case, no run, no worker firing.
Intake into `library/` is done by the owner's own session, on the owner's word, never by a worker: join the bytes, compare sha256 with
the library (a duplicate is not added: `library_path` = the existing file, `note` says so), read it, split a file over 95 MB
(GitHub refuses 100 MB), add it under the matching subfolder and to its INDEX, commit, push; then set `library_path` (and `note`).
The page removes the bytes of a row on the owner's click; a row with `library_path` stays without them.
A ZIP (`application/zip`, `zip_files` = files inside) is stored whole. At the intake it is opened in a new empty directory (paths that
leave it refused, inner ZIPs opened too); each file inside is handled as above, its folder names (the विभाग) kept in the library path and
INDEX; `library_path` = the folder, `note` = how many added / already there / unreadable.
A row with `library_path` null and a `note` that starts with "खाजगी संदर्भ" = private reference: the file is kept on the page only and is
never committed to this repository. Its bytes must not be removed.
A worker uses `library/`, plus the private references (read only, tools/work_rules/audit.md). It reads no other `ref_files` row.
