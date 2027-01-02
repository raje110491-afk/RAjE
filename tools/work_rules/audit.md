# Audit method (लेखापरीक्षण कक्ष) — binding rules for one audit run

Scope: one local body (ग्रामपंचायत / पंचायत समिती / जिल्हा परिषद / नगरपंचायत / नगरपरिषद / संकीर्ण संस्था) for one financial year — tenders and
purchases, development works (CC road, CC drain, hall …), registers and forms of the accounts code, salary / pension /
other bills, receipts and recovery, grants. Output: audit objections in Word (tools/build_audit_objections.py), optional
तपासणी नोंद workbook. Worker procedure: docs/WORKER.md. CLAUDE.md applies in full; office.md §1 (sources and
figures), §5 (fonts), §6 (no AI trace) apply.

Every source below was read in the reference library of this repository, folder
`library/sthanik_nidhi_lekhapariksha/` (LIB). Citations: LIB subfolder + file + "पीडीएफ पृ." (page of the PDF file, not the printed page). Tags: **[प्र]** = read
from the page image; **[म]** = clean text layer (English, IndiaCode / CAG); **[ओ]** = OCR of a scan or legacy-font PDF —
the meaning is reliable, but re-read the page image before quoting the words in an objection. Nothing in this file is
from memory; a check without a library source is listed in §4 "स्रोत उपलब्ध नाही", never silently added.

Short names used below:
| Short | LIB file |
|---|---|
| GPC | 01_adhiniyam_niyam_sanhita/Maharashtra Gram Panchayat Accounts Code 2011 (Marathi, Gram Panchayat Lekha Sanhita).pdf |
| ZPC | 01_adhiniyam_niyam_sanhita/Maharashtra Zilla Parishads and Panchayat Samitis Accounts Code 1968 (Marathi, Lekha Sanhita).pdf |
| ZPCE | 01_adhiniyam_niyam_sanhita/Maharashtra Zilla Parishads and Panchayat Samitis (Contingent Expenditure) Rules 1968 (Marathi, amended upto 31.10.1991).pdf |
| MMAC | 01_adhiniyam_niyam_sanhita/Maharashtra Municipal Account Code 2010 for Municipal Councils accrual (English, corrected Dec 2010).pdf — the DRAFT code ("Final Draft", notification of draft rules, pdf p. 13); the notified 2011 code is not in LIB (§4) |
| PWAC | 01_adhiniyam_niyam_sanhita/Maharashtra Public Works Account Code 1967 reprint 1984 (English).pdf |
| AGM | 01_adhiniyam_niyam_sanhita/Manual of Instructions for Audit of Local Bodies Maharashtra 2017-18 (AG Audit-II Nagpur).pdf (manual page = PDF page) |
| LFAA | 01_adhiniyam_niyam_sanhita/Maharashtra Local Fund Audit Act 1930 (English, text as on 04.06.2024).pdf |
| GR-2023 | 02_shasan_nirnay/2023-08-24 Finance Uniformity coordination efficiency of audit 202308241040291605.pdf (वित्त विभाग शा.नि. क्र. स्थानिले-2023/प्र.क्र.49/कोषा प्रशा-4, दि. 24.08.2023) |
| GR-2011 | 02_shasan_nirnay/2011-03-16 RDD Precautions by auditor before objections 20110319110350001.pdf (ग्रा.वि. व ज.सं. परिपत्रक क्र. लेखाप 2011/प्र.क्र.18/वित्त-8, दि. 16.03.2011) |
| GR-2014 | 02_shasan_nirnay/2014-11-18 RDD New procedure for village panchayat audit 201411181200394420.pdf (परिपत्रक क्र. लेखाप-2014/प्र.क्र.55/वित्त-4, दि. 18.11.2014) |
| FC15 | 04_margadarshak_sahitya/DoE_15thFC_Operational_Guidelines_Rural_Local_Body_Grants_2021-26_dt14.07.2021.pdf |
| ACH | 03_lekhapariksha_ahwal/sansthanik/LFA Audit Report Achalpur Municipal Council 2019-20.pdf (स्थानिक निधी लेखापरीक्षा, अमरावती) |
| PRC51 | 03_lekhapariksha_ahwal/lfa_ekatrit/LFA Audit Review Report PRI Accounts Maharashtra 2021-22 (51st).pdf |

**Topic index: `VISHAY_SUCHI.tsv` (LIB root), read it before drafting.** One line per topic, condensed: `vishay` (topic),
`lagu` (bodies it applies to), `adesh` (department, number, date), `thodkyat` (the point in short), `file`, `pdf_page`.
- It is a pointer, never a source: open `file` at `pdf_page` (scan -> page image), read the whole order, then copy the
  provision verbatim from the page. The short text is never pasted into an objection as the provision.
- Pick the order in force on the date of the transaction (tender date, bill date, purchase date), not the newest one. A line
  that names an earlier / later order or a validity date: check both sides of that date.
- `lagu` says "संस्थेच्या निविदा अटी / आदेशावरून तपासावे" (सार्वजनिक बांधकाम विभाग orders): cite it against a local body only when its
  tender papers, agreement, sanction or an order of its own department applies it; else leave the point out.
- An objection names the order by department, number and date; no page number, no file name (§1).
- Topic not in the index -> 02_shasan_nirnay/INDEX.tsv (`<विभाग>/<file>`), then the GR page itself. INDEX `date` may be the upload date
  of the code (see `date_source`): the date in an objection is always the one printed on the order.

**Directorate checklists and orders: `02_shasan_nirnay/संचालनालय आदेश/`** (94 files; VISHAY_SUCHI topics "तपासणी सूची …", "तपासणी मुद्दे …", "तपासणी …").
- First step of every run: open the checklist of the body and department in hand (ZP by department, GP, miscellaneous bodies, municipal annual
  accounts) and test each of its points against the uploaded records. Its "प्राधिकार" column names the rule / GR for the point.
- They are internal directions of the Directorate to its auditors: never cited in an objection as the provision the body broke. Take the
  rule / GR named there, read it in LIB, quote from it; not in LIB -> "____" / run warning. Old checklists name repealed orders and old
  limits: use the one in force on the date of the transaction.
- Audit quantum, selected months, tour and staff matters in these orders never appear in any output.

**Department pack:** ZP / PS लघुपाटबंधारे (लघु सिंचन, जलसंधारण) case -> read tools/work_rules/laghu_patbandhare.md before §2.
कृषी विद्यापीठ (डॉ. पं.दे.कृ.वि., अकोला; its colleges and offices; `misc`) -> read tools/work_rules/krishi_vidyapeeth.md before §2.

**Past objections: `03_lekhapariksha_ahwal/AKSHEP_SUCHI.tsv` + `03_lekhapariksha_ahwal/ocr_text/`, read them before drafting.**
What earlier Local Fund audits found on the same kind of transaction: the 51st review report of the PRI accounts (2021-22, laid before the
पंचायत राज समिती; every para of chapters 3-5) and municipal council / nagar panchayat audit reports.
- `AKSHEP_SUCHI.tsv`: `srot` (report), `lagu` (body level), `vibhag` (department), `parichhed` (para no.; "-" for municipal reports, one line per
  page), `vishay` (heading), `sanstha` (body, year), `mudde` (points raised, by keyword), `file`, `pdf_page`.
- Use: filter by `lagu` + `vibhag` (ZP / PS / GP) or by `mudde` (municipal), read 3-5 of the nearest paras in `ocr_text/<report>.txt`
  (page mark `=== PDF p. N ===`), and make the list of points to TEST in the case in hand (records, deductions, periods, certificates).
- They are examples of what to check and how it is worded. They are NEVER a source: not cited in an objection, no figure, name or
  finding copied from them. A point goes into an objection only when the uploaded records of this body show it.
- An order or rule named in a past para: find it in VISHAY_SUCHI / INDEX, read the order itself, and quote only from there. Not in LIB ->
  §4 rule ("____" / run warning). OCR digits are not reliable: never take a number or date from `ocr_text/` (`[masked]` = personal / account number removed).
- The binding format (§1) and the ban on directions (§0.5) win over the wording of the older paras.
- 49th and 50th reports (2019-20, 2020-21) and the district PRC reports are in lfa_ekatrit/ but not in this index: their text layer is a
  legacy font, so OCR the pages needed.

## 0. General rules of the audit (apply to every objection)
1. Audit report contents — LFAA s. 9, pdf p. 8 [म]: "Part I—Serious Irregularities— (a) every payment which appears to
   him to be contrary to law, (b) the amount of any deficiency or loss which appears to have been caused by the gross
   negligence or misconduct of any person, irregularity in awarding contracts, decisions, causing revenue loss and
   financial losses caused by policy decisions, (c) the amount of any sum received which ought to have been but is not
   brought into account by any person, and Part II—Other Irregularities— (d) any material impropriety or irregularity
   which he may observe in the accounts other than those mentioned in clauses (a), (b) and (c) above." Every objection
   carries its kalam 9अ / 9ब / 9क / 9ड (ACH uses exactly these headings: pdf pp. 19, 117, 215, 218 [प्र/ओ]).
2. Before an objection: confirm the fact in the record and note that the record was examined — GR-2011, pdf pp. 1-2 [ओ]
   ("सबब लेखापरिक्षकांनी एखादा आक्षेप नोंदवताना त्याबाबत योग्य ती खात्री करुन घ्यावी"; all documents / reports /
   files examined to be recorded).
3. A dated half margin memo (अर्ध समास ज्ञापन, HMM) precedes every draft para; one HMM per para; its number is cited in
   the para; records not produced also get an HMM — GR-2023 para 6.1-6.4, pdf p. 6 [ओ]. The worker cannot issue it: the
   spec field `hmm` stays "____" unless the auditor's instruction gives the number.
4. Writing quality — GR-2023 para 8.2, pdf pp. 7-8 [प्र]: "समुचित भाषा वापरून, मुद्देसूद आणि वस्तुनिष्ठ मांडणी करून,
   संयुक्तिक प्राधिकार आणि अचूक आकडेवारी नमूद करून निश्चित निष्कर्ष नोंदविण्यात यावेत" and "अचूकता (Accuracy),
   संक्षिप्तता (Brevity) आणि सुस्पष्टता (Clarity)".
5. Few, consolidated paras; NO directions — GR-2023 para 8.3, pdf p. 8 [प्र]: similar paras are consolidated ("एकसुरी
   लेखापरीक्षा आक्षेप परिच्छेद स्वतंत्ररीत्या बहुसंख्येने न नोंदविता त्यांचे एकत्रीकरण करुन"), and "लेखापरीक्षा आक्षेप
   परिच्छेदांमध्ये ‘शासनाची / सक्षम प्राधिकाऱ्यांची मान्यता घ्यावी, लेखापरीक्षणाची खात्री पटवावी, पूर्तता करावी,
   स्पष्टता करावी, खुलासा करावा, प्रयोजन स्पष्ट करावे, जबाबदारी निश्चित करावी, प्रशासकीय कार्यवाही करावी’ असे किंवा
   अशा आशयाचे निर्देश किंवा सूचना अजिबात करण्यात येऊ नयेत." The builder refuses these phrases outside quotes. The
   older samples (ACH 2021: "उपरोक्त अभिप्रायांची अनुपालनासह पूर्तता करावी", "खुलासा होणे आहे") predate this GR and are
   NOT copied on that point.
6. Records not produced — GR-2014 paras 2.2-2.4, pdf p. 2 [ओ] (action under the LFA (Amendment) Act 2011 s. 8); the
   finding is written as a fact ("… लेखापरीक्षणास सादर करण्यात आले नाही"), with the HMM.
7. Report time limits (for the auditor's information, not an objection): LFA Act s. 8 and Village Panchayats Act s.
   140(1) — 3 and 2 months — GR-2023 para 8.6, pdf p. 8 [प्र].

## 1. Objection format (binding, owner 29.12.2026)
The auditor gave ONE format ("2024-2025_607_28192.doc") for every objection file from now on: "font, size, justification
as it is; this format continues; nothing of your own". tools/build_audit_objections.py IS that format (its docstring
lists the six tables and the spec); a table the auditor asks for in a point is built with it too (office.md §8); never restyle its output, never add a cover, heading, summary table, quote section,
closing line or signature.
How the format writes (28 objections read):
1. **Title** names the work / purchase and ends "… अनियमिततेबाबत." / "… खर्चाबाबत."; the summary box repeats it.
2. **Opening** (`tapshil`): "<संस्था / विभाग> येथील सन <वर्ष> या वित्तीय वर्षाचे लेखापरीक्षण करता … कामांचा तपशिल पुढील प्रमाणे
   आहे." Then a particulars table. Works: one column per work, rows अ.क्र., बांधकामाचे नाव, प्रशासकीय मान्यता (क्र./दिनांक,
   रक्कम), योजनेचे नाव, करारनामा क्र., तांत्रिक मान्यता, कार्यारंभ आदेश व मुदत, कंत्राटदाराचे नाव व दर, मोजमाप पुस्तिका क्र. व पान
   क्र., कामाचे एकूण मूल्यांकन, काम पूर्णत्वाचा दिनांक, प्रमाणक क्र. दिनांक व रक्कम, कपातीवजा निव्वळ देय, कामावरील मागील खर्च,
   कामावरील एकूण खर्च, कामाची स्थिती; more than 3 works -> a further table. Purchases / services: vouchers (प्रमाणक क्र.,
   दिनांक, रक्कम, तपशील, एकूण) and the comparative table of the offers. The मोजमाप पुस्तिका पान क्र. is a fact of the format's own row and
   stays. Only rows the record supports; a value it does not
   give = "नमूद नाही" when the document lacks it, "अस्पष्ट" when unreadable.
3. **Points** (`abhipray`), numbered by the builder: provision with its full reference (code + rule, or department, GR
   no., date, para) -> what was required -> what the record shows -> the effect. One matter per point; prose, no headings.
   Exception: सेवा पुस्तक objections (rules in a few places only, no effect, one numbered sentence per missing entry) and the layouts
   of works and voucher objections: owner_rules.md §9, binding.
4. **Orders and letters** (owner 29.12.2026): wherever an administrative / technical sanction, work order, tender notice,
   agreement, letter or certificate is cited (particulars table and points alike) write: designation of the officer who
   SIGNED it, office name, जावक क्रमांक, date, then amount / period. Pattern: "<पदनाम>, <कार्यालय>, जा.क्र. <क्रमांक>, दि.
   <dd/mm/yyyy>, रु.<रक्कम>". The signatory's personal name is never written, the contractor's name is. Designation and
   office are read from the signature block / letterhead of that very document; the order itself is not uploaded -> a
   later order of the work often names it with officer, office, number and date (the "संदर्भ" list at the head of the
   कार्यारंभ आदेश): take all four from that line; what no document gives = "____" + warning naming the missing order. Different
   numbers for one order -> the table carries the one given together with the officer's designation, the difference is a
   point. A condition that stands ONLY in the office noting (टिप्पणी)
   IS made a point (owner 29.12.2026), introduced "निविदा मंजुरीच्या अटीनुसार …" without the word टिप्पणी, the condition's
   number or a page; its source goes to `sources`.
5. **Not in the Word text**: page numbers of any file ("पृ. 3"), "संदर्भ क्र.", any reference to the office noting (टिप्पणी),
   library file names, "पडताळणी अपूर्ण", working notes -> spec `sources` (one per
   point: provision source + document page) and run warnings. The builder refuses them in the text.
6. **Codes** (योजना संकेतांक, लेखा शिर्ष, निधीचा स्त्रोत, अर्ध समास क्र. / दिनांक, ऑडीट कार्यालय संकेतांक, लेखा परीक्षकाचा संकेतांक): only
   from run `audit_codes` {lekhaparikshak, audit_karyalay, hmm_no, hmm_date}, the instruction or this case's own documents, else "____" + warning. NEVER copied from a format / sample file:
   the names and codes in it belong to other auditors and other objections.
7. The format file gives layout and manner only. Its facts, GR numbers and points are not sources: a provision is used only
   after it was read (WORKER.md §3.4); if it cannot be read -> source "____" + warning.
Digits are English everywhere. Order of objections: 9अ, 9ब, 9क, 9ड; within a kalam by amount.

Amount terms: **गुंतलेली रक्कम** = the total of the transaction / voucher examined; **आक्षेपाधीन रक्कम** = the part held
irregular (ACH p. 44: whole bill 2,71,275 under objection); **वसूलपात्र रक्कम** = the part to be recovered (ACH p. 46:
100,106 of 8,32,502). Every figure computed from the documents with the working in `hishob` (not printed).

## 2. Checklists (each item: what to check — source)
### 2.0 Which code applies
- gp: GPC (2011, under Bombay VP Act s. 176; GPC pdf p. 2 [ओ]). ps / zp: ZPC (1968) + ZPCE. np / npr: MMAC (draft 2010);
  where MMAC is silent on works, MMAC r. 142 (pdf p. 42 [म-OCR]): "procedures prescribed in the rules framed by the Public
  Works Department … shall apply" -> PWAC.
- Contingent / purchase rules of the State (Maharashtra Contingent Expenditure Rules 1965, BFR, MTR) are in LIB as scans
  (01_…); used only where a body's code points to them.

### 2.1 Development works (CC road, CC drain, hall …)
GP (GPC chapter 12, pdf pp. 25-30):
1. Work is "मूळ बांधकाम" or "दुरुस्ती व देखभाल" — classification — GPC r. 49(1)-(3), pdf p. 25 [प्र].
2. Administrative sanction for every work from GP fund as per परिशिष्ट 3 — GPC r. 51(1), p. 25 [प्र].
3. AA proposal carries the plan and estimate in नमुना 20 — GPC r. 51(2), p. 25 [प्र].
4. Estimate prepared by the PS Junior Engineer (or GP's own staff, approved by PS JE / Dy. Engineer) — GPC r. 52, p. 25 [प्र].
5. Technical sanction within the officer's limit: JE / Branch Engineer PS up to ₹25,000; Dy. Engineer ZP up to ₹1,00,000;
   Executive Engineer ZP up to ₹25 lakh; Superintending Engineer above ₹25 lakh — GPC r. 52 table, p. 25 [प्र].
6. Project register (प्रकल्प नोंदवही) kept with AA and TS dates — GPC r. 53(1), pp. 25-26 [प्र].
7. Budget provision before starting the work — GPC r. 53(6), p. 26 [प्र].
8. Revised plan and estimate approved before completion when the original estimate rises by more than 10 % or ₹10,000,
   whichever is less, or the design changes — GPC r. 53(10), p. 26 [प्र]; no important design change without GP approval —
   r. 53(12) [प्र].
9. A work left partly done and restarted: new rates, fresh AA and TS — GPC r. 53(11), p. 26 [प्र].
10. No oral orders for works (oral order in urgency confirmed in writing) — GPC r. 53(15), p. 26 [प्र].
11. Work-order book (कार्यादेश वही) for every contract work — GPC r. 54(2), p. 26 [प्र].
12. Information board at site for a work above ₹20,000 — GPC r. 54(3), p. 26 [प्र].
13. Departmental (daily wage) work: muster roll in नमुना 19, checked at site by the Sarpanch, serially numbered and sealed,
   stock in नमुना 15, separate muster roll per work, unclaimed wages credited to GP fund after one month — GPC r. 55,
   p. 27 [प्र-margin / ओ text].
14. Public sealed tenders for every work above ₹50,000 (local newspaper + public notice; notice contents (क)-(छ)) — GPC
   r. 56(1)-(2), p. 27 [प्र-margin / ओ].
15. Lowest tender accepted, otherwise the GP resolution records the reasons; tender rates updated to the current DSR —
   GPC r. 56(3), p. 27 [ओ].
16. Earnest money at least 1 % of the estimated cost with the tender — GPC r. 56(5), p. 27 [ओ].
17. Excess over the sanctioned estimated rates allowed only within: up to ₹50,000 — up to the estimated rate; ₹50,000-20
   lakh — 5 %; ₹20 lakh-1 crore — 2 %; above 1 crore — (OCR unclear) — GPC r. 56(5) table, p. 28 [ओ; re-read the image for
   the last slab].
18. Work entrusted by ZP / PS: no expenditure beyond the amount received; done under ZP / PS technical guidance — GPC
   r. 56(6), p. 28 [ओ].
19. Block Dy. Engineer records measurement, valuation certificate and completion certificate — GPC r. 57(1), p. 28 [प्र-margin
   / ओ].
20. Rates per the DSR approved by the ZP Standing Committee (ZP & PS Act s. 109(3)) — GPC r. 57(2), p. 28 [ओ].
21. Work strictly per the specification of the approved estimate and the agreement — Sarpanch / Secretary responsible —
   GPC r. 57(3), p. 28 [ओ]; no higher rate promised orally — r. 57(4); extra items with the Dy. Engineer's advice —
   r. 57(5).
22. Contractor ledger (कंत्राटदार खाते वही) with each contractor's works and payments — GPC r. 57(6), p. 28 [ओ].
23. Materials to the contractor only per the agreement; agreement in the ZP PWD form — GPC r. 57(7), p. 28 [ओ].
24. Initial records of works accounts = measurement book and muster roll — GPC r. 58, p. 28 [प्र-margin].
25. Measurement by the PS Dy. Engineer, recorded in नमुना 20(क); every payment based on MB entries — GPC r. 59(1)-(2),
   p. 28 [ओ].
26. MB stock account in नमुना 15, serially numbered, pages counted and certified by the Sarpanch; entries in sequence, no
   blank / torn page (blank page crossed and signed with reason), entries in ink, no overwriting — GPC r. 59(3)-(5),
   pp. 28-29 [ओ].
27. Daily-wage work: muster roll + abstract are the account basis; each bill cites MB no. and page — GPC r. 60, p. 29 [प्र-margin].
28. Advances to contractor only exceptionally; secured advance up to 75 % of materials at site, recovered as used — GPC
   r. 61(क)-(ख), p. 29 [ओ].
29. Bill in नमुना 20(ख); quantities in the bill compared with the MB before signing — GPC r. 61(ग), p. 29 [ओ] (form
   title "नमुना - 20 (ख) … कामाचे देयक", pdf p. 80 [ओ]).
30. Check measurement: ZP Dy. Engineer / Executive Engineer checks the JE's MB entries at the percentage of the ZP
   accounts code, dated signature and seal — GPC r. 61(घ), p. 29 [ओ]; that percentage: ZPC r. 168 (item 47).
31. No advance to the Sarpanch or members; no advance in March — GPC r. 61(ङ)-(च), p. 29 [ओ].
32. Completion date = the date the work was actually finished, not the date of final measurement; account closed soon
   after completion — GPC r. 61(छ), p. 29 [ओ].
33. Works under other schemes: AA per परिशिष्ट 3, conditions fixed at AA, fresh AA for changes, evaluation after the year
   placed before GP and Gram Sabha — GPC r. 62(1)-(5), p. 30 [ओ].
34. Inspection checklist for works (नमुना 20): estimates and plans exist; AA and financial sanction by resolution; TS by
   the competent officer; agreements valid; MB entries verified before payment — GPC परिशिष्ट 4 item 28, p. 46 [ओ].
ZP / PS (ZPC, works chapter rules 100-185, pdf pp. 41-66):
35. Deviation without a revised estimate only within the sanctioning engineer's powers; important structural changes and
   excess beyond powers only with the original sanctioning authority's approval — ZPC r. 116-118, p. 44 [ओ].
36. Funds of an AA used only for that work; savings from abandoning part of a project not used elsewhere — ZPC r. 120,
   p. 44 [ओ].
37. Quotations / tenders: works up to the rule 136 limit by sealed quotations (reasons recorded when not called); labour
   co-operative societies within limits and conditions — ZPC r. 136-137, p. 48 [ओ].
38. Tenders always sealed, advertised (newspaper / gazette / public places); notice contents (अ)-(ह); right to reject; open
   opening; earnest money as notified; solvency certificate — ZPC r. 138, p. 49 [ओ].
39. Tender above the sanctioned estimate accepted only within: up to ₹5 lakh 5 %; ₹5-20 lakh 5 % or ₹50,000; ₹20 lakh-1
   crore 2 % or ₹1 lakh; above ₹1 crore 1 % or ₹2 lakh, whichever is more — beyond that a revised estimate — ZPC
   r. 139(1)-(2), pp. 49-50 [प्र].
40. Earnest money at least 1 % of the estimated cost, large enough to cover the loss if security is not paid — ZPC r. 141,
   p. 50 [प्र].
41. Lowest tender normally accepted; reasons recorded for rejecting lower tenders; cases of higher tenders placed before
   the council — ZPC r. 142(1)-(3), p. 50 [ओ].
42. Earnest money of unsuccessful tenderers refunded; successful tenderer's EMD to the deposit register — ZPC r. 143,
   p. 50 [ओ].
43. Contract performance, extra items and rates (r. 144-158) — ZPC pp. 51-55 [ओ; read the page for the item in hand].
44. MB is the most important record; full name / location of the work in every entry — ZPC r. 164, p. 59 [ओ].
45. MB register in नमुना 53 at the Executive Engineer's office (number, holder, issue / return dates) — ZPC r. 165, p. 59 [ओ].
46. Each MB entry opens with: full name of work, location, contractor, agreement no. and date, date of work order, date
   of actual completion, date of measurement — ZPC r. 166(3)(अ), p. 59 [ओ].
47. Check measurement scale: original / special repair works — up to ₹15,000 measured by Sr./Jr. Extension Officer
   (Works), checked by the Dy. Engineer; ₹15,001-25,000 Dy. Engineer 10 %; above ₹25,000 Dy. Engineer checks running bills
   and records final measurement, Executive Engineer checks 5 % or more; repairs above ₹1,000 Dy. Engineer 10 % — ZPC
   r. 168, p. 61 [ओ; figures to be re-read on the image].
48. Check by the Executive Engineer / authorised Dy. Engineer of 10 % of works above the r. 169 limits; date of check and
   differences recorded — ZPC r. 169, p. 62 [ओ]; no payment on the next bill when the check was not done (certificate
   with reasons) — r. 170, p. 62 [ओ].
Nagar Panchayat / Nagar Parishad (MMAC chapter 9, pdf pp. 39-42 [OCR of an encoded text layer; English, reliable]):
49. Work order register in Form 35 — MMAC r. 120, p. 39.
50. Estimates by the Municipal Engineer in PWD / Irrigation forms; tender exceeding the approved cost by 10 % or more
   justified before final sanction — MMAC r. 121, pp. 39-40.
51. Three sanctions: administrative (r. 123), technical (r. 124), final (r. 125) — MMAC r. 122, p. 40.
52. AA authority by council class (A / B / C) and amount: Council / Standing Committee / Subject Committee / Chief Officer
   slabs — MMAC r. 123 table, p. 40.
53. TS by the Municipal Engineer except works up to ₹50,000 — MMAC r. 124, p. 40.
54. Final sanction by the Chief Officer after checking sanctions and budget; work order numbered and entered in the
   register — MMAC r. 125-126, pp. 40-41; commencement sanctioned after final sanction — r. 127, p. 41.
55. Schedule of rates approved by the council; rates not above the State rates; estimate rates not above the SOR, else
   reasons recorded — MMAC r. 128-130, p. 41.
56. No deviation from the estimate without the sanctioning authority; contingencies only for unforeseen items; revised
   estimate when the original is exceeded by more than 10 %, the design changes or a partly abandoned work is taken up —
   MMAC r. 131-132, p. 41.
57. Agreement on stamp paper for contract works above ₹20,000, with terms and penalties — MMAC r. 134, p. 41.
58. All works recorded in the MB and inspected by the Municipal Engineer at least monthly; MB calculations checked by the
   engineer's office and Accounts — MMAC r. 135, p. 42; small works up to ₹10,000 may be measured after completion — r. 136.
59. MB in Form 94, serially numbered; entries crossed when the bill is passed, cross references in bill and MB — MMAC
   r. 137-138, p. 42.
60. Completion report / certificate in Form 95; excess over the estimate explained item-wise (quantity, rate, cost) —
   MMAC r. 139, p. 42.
61. Bill verified by the Head of Department with the MB; payment up to nine-tenths, 10 % retained as security until the
   completion certificate and the defect liability period — MMAC r. 140-141, p. 42.
62. Payment voucher Form 4: tax deduction rate updated, all deductions per law / work order, first / running / final bill
   recorded; first bill — sanctions incl. s. 72, work order register and MB verified; running bill — earlier payments,
   deductions and security; final bill — completion certificate, security conditions, defect period, asset ready —
   MMAC r. 147-155, pp. 43-44.
63. Completed asset entered in the fixed asset register (Forms 38 / 39 / 40) with the completion certificate number; costs
   during construction in the work-in-progress register — MMAC r. 191, 193, p. 49.
All bodies (PWD rules, applied by MMAC r. 142 and by the ZP / GP codes' reference to PWD forms):
64. MB rules: Form 45 (P.W. 9) — PWAC para 10.2.8, pdf p. 87 [म-OCR].
65. Bill forms: first and final bill Form 46, running account bill Form 47, hand receipt Form 48 — PWAC para 10.2.9-10.2.12,
   pp. 87-88.
66. Before the bill, MB description and quantities scrutinised and "contents or area" calculations checked; full rates only
   when work is up to specification, reduced rates with recorded reasons — PWAC para 10.2.14 and Notes 1-2, pp. 88-89.
67. Date of completion = date actually finished, not the date of final measurement; final bill within 5 months of the
   contract period; security deposit refund six months after the contract period or maintenance period, whichever later —
   PWAC para 10.2.14 Notes 3-4, p. 89.
68. Bill quantities compared with the MB, rates and arithmetic checked, running bill compared with the previous bill,
   recoveries shown, pay order for the net amount — PWAC para 10.2.15, p. 90.
Sample-report points (how LFA Amravati applied them, ACH pp. 44-48): delay penalty per agreement clause not levied and no
extension sanction (p. 45, 47); quantity in MB above the estimate (p. 45); royalty on minor minerals recovered short /
xerox passes (p. 45, 48); item paid at a higher rate than the approved rate (p. 46); items exceeding the estimate provision
by more than 25 % without revised sanction (p. 48); asset not entered in the immovable property register (p. 46, 48).
The rules those points rest on (agreement clauses, royalty rules 2015, UDD standing orders 34 / 36 of 2005) are cited in
ACH but are not themselves in LIB (§4).

### 2.2 Tenders and purchases
GP:
69. Contingent purchases: bill in नमुना 12, Sarpanch's sanction, no withdrawal on the shop bill directly; above ₹1,000
   competitive quotations and the lowest accepted; above ₹20,000 tenders and the lowest accepted — GPC r. 44(1)-(2),
   p. 23 [प्र].
70. Certificate on the supplier's bill by Secretary and Sarpanch: goods received in good condition and full quantity, rates
   as approved, entry in the stock register at page … — GPC r. 44(3)(अ), p. 23 [ओ]; bills attached to नमुना 12 and
   cancelled in red ink "चुकते करून रद्द केले" — r. 44(3)(आ) [ओ].
71. Quotations / tenders: specification, last date, samples for bulk purchase, at least 3 quotations or tenders,
   comparative statement, lowest rate incl. tax and transport, reasons in writing when the lowest is not accepted;
   acceptance by the authority of परिशिष्ट 3 — GPC r. 45(1)-(3), p. 23 [ओ].
72. Consumables and purchases entered in नमुना 15 (separate page per item; building materials item-wise); Sarpanch
   verifies the stock every three months — GPC r. 47(1)-(4), p. 23 [ओ].
73. Durable articles in the dead-stock register नमुना 16, physically verified on 30 June and 31 December, shortages
   reported and recovered — GPC r. 47(5)-(7), p. 24 [ओ]; vehicle log book in the prescribed form — r. 47(8) [ओ].
74. Inspection checklist: bills in नमुना 12 before withdrawal; purchases entered in the stock register; tenders for large
   purchases — GPC परिशिष्ट 4 item 20, p. 45 [ओ].
ZP / PS:
75. Purchases of stationery, furniture, equipment by the CEO (or BDO from block grants); construction materials by the
   EE / Dy. Engineer with prior approval and CAFO consultation — ZPC r. 81(1), p. 37 [ओ].
76. Higher tender for supplies accepted on a time condition: penalty clause and higher security — ZPC r. 81(2) / 142(2),
   pp. 37, 50 [ओ].
77. Bulk purchase once a year; slabs ₹1,000-5,000 from approved firms, ₹5,000 and above by quotations from manufacturers /
   suppliers; preference to Govt / co-operative sources; quality certificate by the HOD before purchase — ZPC r. 82-83,
   p. 37 [ओ].
78. Equipment above ₹1,000 each / annual need ₹10,000 per type through the Director of Industries / Central Stores
   Purchase — ZPC r. 84, p. 37 [ओ]; controlled goods from authorised dealers — r. 86 [ओ]; no imports without State
   approval — r. 88, p. 37 [ओ].
79. Supplier's bill certified that goods were received in good condition and entered in the stock register (page) —
   ZPC r. 79, p. 37 [ओ]; contingent register in नमुना 30 — r. 80, p. 37 [ओ].
80. Contingent expenditure powers (BDO, Dy. CEO, HOD, CEO — recurring / non-recurring limits) — ZPCE Schedule अ / ब,
   pdf pp. 2-3 [ओ].
Nagar Panchayat / Nagar Parishad (MMAC Appendix III "Tenders", pdf pp. 151-158 [OCR, English]):
81. Budget provision and AA / financial sanction before inviting tenders; type of tender decided first — MMAC App. III
   para 1-2, p. 151.
82. No splitting of tenders / work orders to fit ceilings; jobs recurring within three months clubbed — App. III para 3-4,
   p. 151.
83. Rate contracts: other parties not more than 5 % above L1; L1 at least 50 % of the work — App. III para 5, p. 151.
84. Tender committee: Chief Officer, Chief Accountant, Auditor, HOD — approves notice, advertisement and time, technical
   and financial evaluation — App. III para 6-7, p. 152.
85. Tender notice contents i-xii (work, estimate, location, time, forms, opening, EMD and security, right to reject) —
   App. III para 10, pp. 152-153.
86. No change in agreement terms after inviting tenders; a change with financial effect needs a fresh tender — App. III
   para 12, p. 153.
87. Eligibility norms (technical, financial, experience, registration); declaration of works in hand — App. III para
   13-15, p. 153; blacklisted contractor / corporator's interest barred — para 16-17, p. 154.
88. Pre-bid meeting for tenders above ₹100 lakh — App. III para 21, p. 155.
89. Tender in duplicate, duplicate sealed and kept in the record section; EMD by draft / FD — App. III para 23-24, p. 155.
90. Security: lump sum or 10 % deduction from bills, returned six months after completion or after the defect liability
   period — App. III para 25, p. 155.
91. Two-envelope system: financial bid opened only for technically qualified bids — App. III para 33, p. 157; Chief
   Officer responsible for the procedure, may cancel on serious irregularity — para 32, p. 157.
92. Purchase without tender only under s. 93(8) with the Collector's prior permission on DGS&D rate contract — App. III
   para 39, p. 158.
All bodies (AG manual):
93. Purchases sanctioned, within appropriation, not split to avoid higher sanction; single-tender / negotiated purchases
   with sanction and recorded reasons — AGM para 7.17 (i)-(iv), p. 69 [म].
94. Quotations opened on the due date and initialled; signed comparative statement checked with the originals; delayed
   quotations; lowest offer accepted or reasons; specification in quotations = notice; stores of defective quality not
   accepted — AGM para 7.17 (v)-(xiii), p. 70 [म].
95. Tenders: wide publicity and notice period, prescribed forms in sealed covers, dated initials on opening, no
   unattested overwriting, comparative statement approved by the competent authority, stock and sale-proceeds of tender
   forms accounted, lowest tender worked out on the total cost — AGM para 7.18, p. 71 [म].
96. Contracts: precise terms, standard form, no variation without sanction, no payment beyond contract rates, signed by
   the competent authority, penalty clause for delay, security deposit of correct amount within time and penalties
   enforced, fag-end-of-year acceptances scrutinised — AGM para 7.19, pp. 71-73 [म].
97. Contingent vouchers: sub-vouchers available, rates as in approved quotations, stamped receipts, "PAID" cancellation,
   stock-entry certificate with page, no erasures, GST correctly paid, payment order in words and figures — AGM para
   7.16 (i)-(xii), pp. 66-67 [म]; muster rolls written daily and checked — para 7.16 (xv), p. 68 [म]; no splitting of
   bills, no withdrawal to avoid lapse, March rush — para 7.16 (a)-(f), pp. 68-69 [म].

### 2.3 Registers and forms
GP — the 33 forms of GPC (titles read from the forms, pdf pp. 52-98, and the rules citing them) with the inspection
checks of GPC परिशिष्ट 4 (rule 80), pdf pp. 43-48 [ओ]:
| नमुना | नाव (GPC) | तपासणी (GPC परिशिष्ट 4 item / rule) |
|---|---|---|
| 1 | अर्थसंकल्प | current budget sanctioned, resolution no./date; 15 % for SC/ST/VJNT/OBC and 10 % women and child welfare provided and spent; supplementary / revised budget — item 13, p. 44 (r. 17-19, p. 8) |
| 2 | सुधारित अर्थसंकल्प | revised budget for the current year — p. 10 [ओ] |
| 3, 4 | वार्षिक लेखे (जमा-खर्च / वर्षअखेर) | annual accounts submitted, date — item 14, p. 44 (r. 26, p. 14) |
| 5 | सर्वसाधारण रोकड वही | entries up to date; daily signatures of Secretary and Sarpanch; cash with Secretary within limit; Sarpanch checks cash at least once in two weeks; balances (bank / post / Secretary); general administration expenditure within 25 %; cash receipts credited to bank, not spent directly — item 15, pp. 44-45 (r. 22, p. 11) |
| 5-क | दैनिक रोकड वही | every receipt first in 5-क, same day in नमुना 5 — r. 22(2)-(5), p. 11 |
| 6 | वर्गीकृत नोंदवही | fully written; all budget heads; no head over budget — item 16, p. 45 |
| 7 | पावती (सर्वसाधारण) | receipts for other revenue — pp. 11, 17-19 |
| 8 | कर आकारणी नोंदवही | kept; yearly approval and resolution no. on the last page; reassessment every four years; date of last reassessment — item 17, p. 45 (chapter 8, pp. 16-17) |
| 9 | कर मागणी नोंदवही | fully written, demands entered; total agrees with the assessment register — item 18, p. 45 (chapter 8, p. 17) |
| 9-क | मागणी बिल | demand bills served — chapter 8, p. 17 |
| 10 | कराची पावती | receipts for tax recovery entered in 5-क and 9 — chapter 8, pp. 17-18 |
| 11 | किरकोळ मागणी नोंदवही | completed — item 19, p. 45 (r. 36, p. 19) |
| 12 | प्रमाणके / देयके | amounts drawn after bills in नमुना 12; purchases entered in the stock register; tenders for large purchases — item 20, p. 45 (r. 44, p. 23) |
| 13 | कर्मचारी सूची व वेतनश्रेणी नोंदवही | pay scales fixed with regard to GP finances; service book of every employee — item 21, p. 45 (r. 39(2), p. 21) |
| 14 | मुद्रांक हिशेब नोंदवही | up to date; balance of stamps correct; Sarpanch verifies monthly — item 22, p. 45 (r. 46, p. 23) |
| 15 | साठा लेखा नोंदवही | all items entered; blank receipt books and cheque books physically verified — item 23, p. 45 (r. 47, p. 23) |
| 16 | जडसंग्रह नोंदवही | all items entered; Sarpanch's year-end verification certificate — item 24, p. 46 (r. 47(5)-(6), p. 24) |
| 17 | जमानत ठेव, अग्रिम व ठेव नोंदवही | advances recorded and recovered; deposit refunds recorded; deposits over three years lapsed — item 25, p. 46 |
| 18 | किरकोळ रोख पुस्तक | kept and up to date; cash balance correct on physical check — item 26, p. 46 |
| 19 | हजेरीपट | accounted in नमुना 15, numbered and sealed; used and filled properly; measurements in part four — item 27, p. 46 (r. 55, p. 27) |
| 20 | कामाचा अंदाज व मोजमाप नोंदवही | estimates and plans; AA / financial sanction by resolution; TS; agreements valid; MB entries verified before payment — item 28, p. 46 (r. 51, 59) |
| 20-क | मोजमाप पुस्तक | MB per r. 59(1), p. 28 |
| 20-ख | कामाचे देयक | bill form, r. 24(2)(ग)(5), 61(ग) — form p. 80 |
| 21 | वेतन देयक नोंदवही | entries correct; Sarpanch's certificate on the bill — item 29, p. 46 (r. 42, p. 21) |
| 22 | स्थावर मालमत्ता नोंदवही | kept and up to date; number of properties; cremation / burial ground — item 30, p. 46 |
| 23 | रस्त्यांची नोंदवही | kept, remarks up to date — item 31, p. 46 |
| 24 | जमिनीची नोंदवही | kept, up to date — item 32, p. 46 |
| 25 | गुंतवणूक नोंदवही | kept; interest received and credited; matured investments received and credited — item 33, p. 46 (chapter 4, p. 7) |
| 26-क / 26-ख | जमा व खर्चाचे मासिक विवरण / मासिक खर्चाचे विवरण | r. 25(6) — forms pp. 87, 91 |
| 27 | लेखापरीक्षणातील आक्षेपांच्या पूर्ततेचे मासिक विवरण | sent monthly to the BDO — r. 73(2), p. 35; form p. 92 |
| 28 | मागासवर्गीय 15 टक्के व महिला बाल कल्याण 10 टक्के (खर्च विवरण) | r. 25(7) — form p. 93 |
| 29 | कर्जाची नोंदवही | loans recorded — r. 29, p. 15; form p. 94 |
| 30 | ग्रामपंचायत लेखापरीक्षण आक्षेप पूर्तता नोंदवही | kept by the Secretary, checked by the Sarpanch; compliance with resolution no./date — r. 73(3), p. 35; form p. 95 |
| 31 | प्रवास भत्ता देयक | r. 24(2)(ग)(2) — form p. 96 |
| 32 | ठेव परतावा देयक | r. 24(2)(ग)(3), p. 12 |
| 33 | वृक्ष नोंदवही | r. 70 — form p. 98 |
Other GP checks of परिशिष्ट 4 (pp. 43-48 [ओ]): monthly GP meetings and minutes (item 7); six Gram Sabhas incl. before 31
May, 15 Aug, 2 Oct, 26 Jan, minutes, quorum, women's sabha (item 8); encroachments (9); house numbering (10); tax
collection position and percentage, demand fixed in April, members' arrears (11); cattle pound register and deposits
(12); birth / death / marriage registers (34); 5 % District Village Development Fund contribution and loan repayment
(35); Rural employment fund (36); employees' provident fund contribution (37); audit — pending objections and amounts,
compliance within three months, misappropriation status (38); subject files (39); water supply — 80 % / 20 % of water
charges to the ZP maintenance fund (40); centrally sponsored schemes — funds, works, expenditure (41).
GP grants register (अनुदान नोंदवही) with utilisation certificates — GPC r. 38(1)-(3), p. 20 [ओ].
GP audit compliance: report placed per VP Act s. 140; monthly नमुना 27 to the BDO; नमुना 30 register — GPC r. 73,
p. 35 [ओ]; misappropriation / loss reported to the Chief Auditor LF and the CEO — GPC r. 74, p. 35 [ओ].

ZP / PS: ZPC forms named in the rules read: नमुना 4 किरकोळ रोख पुस्तक (r. 77, p. 36), नमुना 20 / 21 / 22 (accounts,
p. 33), नमुना 27 (allowance claims, p. 36), नमुना 30 आकस्मिक खर्चाची नोंदवही (r. 80, p. 37), नमुना 31 मागणीपत्र
(r. 83, p. 37), नमुना 35 (r. 93, p. 39), नमुना 47 दरांची यादी (r. 131, p. 47), नमुना 53 मोजणी पुस्तकांची नोंदवही
(r. 165, p. 59) [all ओ]. The complete ZPC list of forms is in its index (pdf pp. 2-14) and forms appendix — §4.

Nagar Panchayat / Nagar Parishad — MMAC index of forms, pdf pp. 9-11 [OCR, English]: primary vouchers 1-9 (1 Statement of
Demand Raised / Income Accrued, 2 Receipt, 3 Challan, 4 Payment Voucher (works & suppliers), 5 Journal Voucher, 6 Contra
Voucher, 7 Tearaway slip, 8 Claim Form, 9 Stop Payment Order); primary books 21-24 (General Cash Book, General Bank Book,
Journal, General Ledger); registers 31-57 (31 Cheque Issue, 32 Licenses, 33 Hire of Municipal Property, 34 Miscellaneous
Sales, 35 Work Order, 36 Bills Received, 37 Unpaid Amounts, 38 Lands, 39 Immovable Properties, 40 Movable Properties,
41 Work In Progress, 42 Investments, 43 Imprest Advances, 44 Inventory, 45 Advances to Employees, 46 Loans, 47 Deposits
Received, 48 Security Deposits, 49 Grants, 50 Demand Register, 51 Notices & Warrant Fees, 52 Salary Payable, 53 Budget
Detailed Estimate, 53A-53C budget summaries and re-appropriation, 54 Pension Register, 55 PPO Register, 56 Gratuity,
57 Audit Register of Pension); demand notices 71-73; financial statements 81-85; departmental records 91-117 (91 Receipt
Books, 94 Measurement Book, 95 Completion Report, 96 Disallowance Statement, 97 Acquaintance Roll, 99 Bank
Reconciliation, 100 Stamp Account, 101-104 material receipt / requisition / issue / closing stock, 105 Paybill and
Acquittance Roll, 106 Increment Certificate, 107 TA Bill, 108A/B Salary Reserve Fund, 112 PPO, 113 Pension Bill, 115-117
Provident Fund ledger / broadsheet / day book); other registers 201-222 (205 Register of Measurement Books, 207
Assessment List, 208 Scale Register, 215 Muster Roll …). What each is checked for: the MMAC rule that prescribes it
(e.g. r. 120 Form 35, r. 137 Form 94, r. 139 Form 95, r. 145 Form 36, r. 191 Forms 38-40, r. 350 Form 105, r. 352 Form
106, r. 354 Form 52); bank reconciliation monthly — r. 371, p. 72; cash / bank book balanced daily — r. 368, p. 72.

### 2.4 Salary bills
98. GP: service conditions per Bombay VP (Recruitment) and Service Conditions Rules 1960; नमुना 13 register signed by the
   Sarpanch; permanent and temporary staff separate with order and period — GPC r. 39(1)-(3), p. 21 [ओ].
99. GP: pay and allowances not above 25 % of the budget — GPC r. 39(4), p. 21 [ओ].
100. GP: no payment before the due date; separate bill on removal / resignation / death — GPC r. 40, p. 21 [ओ].
101. GP: increment after one year in a time scale with GP approval, increment form — GPC r. 41, p. 21 [ओ].
102. GP: pay bill prepared and verified by the Secretary, sanctioned by the Sarpanch after checking posts and staff
   against नमुना 13 — GPC r. 42(1)-(2), p. 21 [ओ].
103. ZP / PS: pay bills drawn by cheque in the DDO's / BDO's name, acquittance obtained; the signing officer personally
   responsible until paid; illiterate payee's thumb mark attested — ZPC r. 75-76, pp. 35-36 [ओ]; petty cash book नमुना 4,
   undisbursed balance verified — r. 77, p. 36 [ओ].
104. NP / NPR: salary paid on the last working day; pay bill = verified salary payable register (Form 105); acquittance /
   Form 97 — MMAC r. 348-351, p. 70.
105. NP / NPR: increment certificate Form 106; efficiency bar declaration — MMAC r. 352-353, p. 70.
106. NP / NPR: salary payable register Form 52; first salary only after authorisation checked with the scale register
   Form 208 — MMAC r. 354-358, pp. 70-71.
107. NP / NPR: unpaid salary beyond three months to the unpaid salary account — MMAC r. 362, p. 71; recoveries from pay
   bills (fines, advances, pension / PF, income tax, LIC, society, security) — r. 364, p. 71; arrears not claimed within a
   year need council sanction — r. 366, p. 72.
108. All bodies: acquittance for each amount, undisbursed pay credited after three months, arrears drawn in separate
   bills with a note on the original bill, disbursements traceable in the cash book — AGM para 7.23 (i)-(iv), p. 76 [म].
109. Nominal check with service books, increment certificates, promotion / pay fixation orders, leave and suspension
   orders, Government orders on scales and allowances; 20 % of increments and pay fixations of the period — AGM para
   7.23 Nominal check (b)-(d), pp. 77-78 [म].
110. Service books (written as owner_rules.md §9 says): prescribed form, up to date, first page attested every five years, every event attested, verification
   of service certificates, date of birth unchanged without sanction, pay entries = pay bills, increments after excluding
   non-counting periods, leave recorded, no pay after superannuation, those retiring in five years selected — AGM para
   7.23 Check of service books (b)(i)-(xiv), pp. 79-80 [म].
111. Leave accounts correct; staff retiring before the next audit checked first — AGM pp. 80 [म].
112. TA bills: advances adjusted, claims within one year, acquittance, undisbursed credited after three months,
   controlling officer's countersignature test — AGM para 7.24, p. 81 [म].
113. GPF (Class IV maintained by the body): subscription 6 % to 100 % of pay, nominations, advances sanctioned and
   recovered in 24 / 36 instalments, interest at the Government rate, ledger and broadsheet agree with pay bill
   deductions — AGM para 7.27, pp. 82-86 [म].

### 2.5 Pension bills
114. NP / NPR: pension fund contributions and interest in the accounts; pension sanction, PPO, pension bill, female
   pensioners' half-yearly declaration, minor pensioner's guardian — MMAC Appendix IV paras A-Q, pdf pp. 159-161 [OCR,
   English]; registers Forms 54 Pension Register, 55 PPO Register, 56 Gratuity, 57 Audit Register of Pension, 112 PPO,
   113 Pension Bill, 114 declaration — MMAC forms index, p. 10.
115. All bodies: service books of employees due to retire — the only document for verification of service for pension —
   AGM para 7.23 Check of service books (a), (b)(xiv), pp. 78-80 [म].
Pension / gratuity / commutation / family pension amounts are computed only from the sanction order and the rule the
order cites; the calculation rules themselves are not in LIB (§4).

### 2.6 Receipts, recovery and other bills
116. GP: tax demand fixed and reassessed every four years; demand bills; receipts in नमुना 10 entered in 5-क, 9 and 6;
   year-end agreement of नमुना 9 recovery with नमुना 6 — GPC chapter 8 (r. 30 onward), pp. 16-18 [ओ]; misc. revenue in
   नमुना 11 / receipt नमुना 7 — r. 36, p. 19 [ओ]; receipt books accounted in नमुना 15 — p. 5 [ओ].
117. NP / NPR: receipt books accounted (Form 91); daily collections verified; remittance same or next day; dishonoured
   cheques — MMAC chapter 7 r. 75-109 (index p. 3) and r. 369-370, p. 72.
118. NP / NPR: demand register Form 50, bills of taxes Form 71, remission / write-off, provision for unrealised taxes —
   MMAC chapter 23 r. 327-343 (index p. 6) [read the rule page before citing].
119. Market / lease auction: e-auction and recovery of the contract amount with late fee per agreement (as LFA Amravati
   applied UDD circular संकीर्ण 2017/प्र.क्र.127/नवि-20 dt. 20.05.2018, ACH p. 21 [प्र]) — the circular itself is not in
   LIB (§4).
120. Remittances into treasury / bank verified; withdrawals verified with treasury records — AGM para 7.20-7.21,
   pp. 73-74 [म]; receipt books audited — AGM para 7.4, p. 59 [म].
121. Head of Audit (NP / NPR): all expenditure covered by budget and sanction; all amounts due brought to account and
   correctly classified — MMAC r. 472-473, p. 94; embezzlement reported to the Chief Auditor — r. 470, p. 94.

### 2.7 Grants (Finance Commission and others)
122. GP: grant register with purpose, amount, period, expenditure and utilisation certificate; grant spent only for its
   purpose — GPC r. 38(1)-(3), p. 20 [ओ].
123. NP / NPR: grant register Form 49; separate bank account; expenses and interest on grants; unutilised grant repaid —
   MMAC chapter 22 r. 313-326 (index p. 6) [read the rule page before citing].
124. 15th FC (rural, 2021-26): 60 % tied (drinking water / rainwater harvesting / recycling and sanitation / ODF), 40 %
   untied — FC15 pdf p. 2 [ओ]; untied (basic) grants for felt needs "except for salaries & other establishment costs"
   — FC15 pdf p. 7 [ओ]; tied grants 50 % sanitation / ODF and 50 % drinking water — p. 7 [ओ]; accounts of FC-XV grants on
   eGramSwaraj and payments through the eGramSwaraj-PFMS interface from 2021-22; audit on 'Audit Online' — FC15 para 8,
   p. 8 [ओ]; provisional and audited accounts online as entry condition — pp. 5-6 [ओ]; separate bank account allowed —
   p. 7 [ओ].
125. Grant releases: state releases within ten working days, else with interest — FC15 p. 7 [ओ] (check the date of credit
   to the body against the release order).

Count: 125 numbered checklist items, plus the GP form table (35 rows), the ZP / MMAC form lists and the GP परिशिष्ट 4
general checks — all with LIB citations.

## 3. Language of the objections
1. Marathi, official style; short sentences, one point each; respectful plural for persons ("यांनी"); figures with
   "रुपये …/-" or "रु. …/-"; dates "दि. 31.03.2020"; office.md §3.2 (respect, office language forms) applies to
   own text; quotes and the document's own wording stay verbatim.
2. Facts only from the documents (document + page kept in spec `sources`, not printed); a missing document is stated as the finding; no opinion
   or motive ("हित जोपासले", "दुरुपयोग होऊ शकतो" — not used); no directions (GR-2023 para 8.3, §0.5).
3. Every amount is computed: the working in `hishob` (quantity x rate, approved vs paid rate, days x penalty
   rate, gross minus deductions, estimate vs MB vs bill); a value the documents do not give = "____" + warning. Never a
   rounded or assumed figure.
4. Two documents disagree -> both shown with their pages, no choice made, warning (office.md §1.5).
5. No AI trace, no working notes, no "—" / "→" in own text (office.md §6).

## 4. स्रोत उपलब्ध नाही (checks the auditor needs, without a source in LIB)
Read the documents the body produced and the GR the documents cite (a copy uploaded with the documents, else the
official site gr.maharashtra.gov.in; read the GR page itself) before writing "____" + warning. Do not write these from memory.
1. District / State Schedule of Rates (DSR / SSR) of the year — needed for "estimate as per DSR / SSR" (GPC r. 56(3),
   57(2) and MMAC r. 128-130 require it, but the rate books are not in LIB).
2. Now in LIB (VISHAY_SUCHI "कपात", "विमा"): royalty from 01.07.2021 and its surcharge, labour welfare cess, GST TDS, insurance. Still
   missing: royalty changes after 2021, income tax TDS rates on contractor bills.
3. Now in LIB (VISHAY_SUCHI "कामे"): standard specifications vol. 1 and 2, municipal quality tests (स्थायी निर्देश क्र. 37), defect
   liability, third-party technical audit of 02.03.2009. Missing: the revised third-party GR of 28.03.2018.
4. Time extension and liquidated damages — only the agreement's own clauses (ACH relies on "करारनामा अट क्र. 10"); the
   standard B-1 / B-2 agreement forms are not in LIB.
5. Now in LIB (VISHAY_SUCHI "निविदा", "खरेदी"): e-tender limits by department, tender periods, purchase manual 01.12.2016 with
   the 07.05.2021 change, GeM 24.08.2017. Missing: RDD GR 26.07.2016 (periods), PWD GR 27.09.2018, any later purchase policy.
6. Notified Maharashtra Municipal Councils Account Code 2011 (ACH cites "लेखासंहिता 2011 नियम 131, 190, 392-394, 470-471");
   LIB has only the 2010 final draft (rule numbers close: r. 131 variation of estimates, r. 191 fixed assets, r. 470-473
   embezzlement / head of audit) — confirm the number in the notified code before citing.
7. Municipal standing orders 30, 34, 36, 37 are now in LIB (02_shasan_nirnay/नगर विकास विभाग/, VISHAY_SUCHI). Others (27, 35 …) are not.
8. Salary: 6th / 7th pay revision rules and pay matrix, pay fixation rules, DA rate GRs by period, DCPS / NPS GRs,
   profession tax rates, GIS rates, income tax — many of these GRs are now in LIB under 02_shasan_nirnay/वित्त विभाग/ and
   नगर विकास विभाग/ (search INDEX.tsv; not yet in VISHAY_SUCHI): read the GR page and its period before use; not found -> "____".
9. Pension: Maharashtra Civil Services (Pension) Rules 1982, commutation tables, family pension rules, gratuity rules —
   search 02_shasan_nirnay/INDEX.tsv (वित्त विभाग) first and read the page; else not in LIB (MMAC App. IV covers only the
   municipal pension fund procedure).
10. 16th Finance Commission rural guidelines 2026-31 (LIB has the scanned DoE guidelines of 21.05.2026 — not yet read;
   read the page before citing) and the State GRs on 15th FC fund flow to GPs (LIB has RDD GRs 2015-12-21, 2017-11-03,
   2019-01-14, 2021-08-26, 2021-12-10 — scanned, not yet extracted).
11. Full list of ZPC forms with titles (index pdf pp. 2-14 OCR unreadable) and GPC परिशिष्ट 3 financial powers table
   (rotated table, pdf pp. 40-42, OCR unreadable) — the sources ARE in LIB; read the page image when a check needs them.
12. BFR, MTR, Maharashtra Contingent Expenditure Rules 1965 and the Manual of Financial Powers 2015 — in LIB as scans /
   broken text layers, not extracted here.
