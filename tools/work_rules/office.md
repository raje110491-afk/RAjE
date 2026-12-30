# Office file rules — binding for every output file of an audit run (case `work_type` "office")

The लेखापरीक्षण कक्ष page queues each audit as an office-type case (`work_type` "office"): the inputs are uploaded
documents, the outputs are Word (`docx`), Excel (`xlsx`) or PDF (`pdf`) files (run `outputs`; `[]` = answer only, in the
run summary). Config: tools/office_work.json. Worker procedure: docs/WORKER.md. The audit method itself is
tools/work_rules/audit.md; this file holds the general rules for sources, figures, files, fonts and language that
audit.md refers to (§1, §2, §3, §5, §6, §7). CLAUDE.md applies in full.

## 1. Sources and figures
1. Read every input completely before doing anything: each source document (`extra_doc`), the auditor's format / sample file
   (`template`) and, on a later run, the previous result (`office_output`). Scans / images: every page as an image (OCR
   only to help, docs/WORKER.md §3.2); Excel every sheet incl. hidden ones (openpyxl); Word every paragraph and
   table incl. headers / footers (python-docx); PPT every slide and its notes. Numbers, dates, names: read twice.
2. Nothing of your own: no guessed, assumed, rounded or "typical" value; no fact, opinion or conclusion the inputs do not
   carry. Keep apart what the data shows and what it does not show.
3. Every figure is traceable to its source: file name + page (PDF / Word) or sheet + cell (Excel) or slide (PPT).
4. A value the inputs do not give, or that cannot be read -> "____" in the output + a run warning
   "पडताळणी अपूर्ण — <file>: <what> (<where>) उपलब्ध नाही / अस्पष्ट". Never invented, never left out silently.
5. Two inputs disagree on a value -> both are shown with their sources (Excel: the पडताळणी sheet; Word / PPT: a short
   line where the value is used) + a warning; no choice of your own.
6. Instruction vs these rules: the rule wins + warning "पडताळणी अपूर्ण — सूचना '…' नियम … मुळे लागू केली नाही".
   Anything the instruction or audit.md does not ask for (extra columns, totals, charts, colours beyond §4, comments) is
   not added — except the पडताळणी sheet (§2.3), which is always there.

## 2. Excel (`xlsx`)
1. Every calculated value is a LIVE Excel formula (`=SUM(B2:B9)`, `=B4-C4`, `=ROUND(D2*12,0)`), never a typed result.
   Only the source figures are typed in, as numbers (not text). Percentages / averages / differences likewise formulas.
2. No error value: tools/office_check.py recalculates the workbook with LibreOffice and fails on #REF! #DIV/0! #VALUE!
   #NAME? #N/A #NUM! #NULL!. Guard a division whose divisor may be 0 or "____" with `=IF(C2=0,"____",B2/C2)` only where
   the input really has such a row.
3. Sheet "पडताळणी" in every workbook that has a number or formula: one row per source figure — sheet!cell where it is
   used, the value, the source (file name, page / sheet!cell / slide), and "____" rows for the missing ones (§1.4). Its
   header row: "अ.क्र. | आकडा (शीट!सेल) | मूल्य | स्रोत (फाइल, पृ. / शीट!सेल)". Formula cells need no row (the formula
   is its own trace); a total checked against a total printed in a source gets a row comparing both with a formula.
4. A template given (`template`, xlsx / xls / csv): fill THAT workbook — its sheets, headers, column order, merged cells,
   number formats and print settings stay as they are; nothing redesigned, renamed or reordered. Only empty cells are
   filled and formula cells added where the template expects totals. The पडताळणी sheet is added at the end.
5. No template: one table per sheet, header row bold and frozen; numbers stored as numbers, dates as dates (shown
   `dd.mm.yyyy`); column widths fitting the text.

## 3. Word (`docx`) and PDF (`pdf`)
1. A template given (docx / doc): fill it, keep its layout, headings, tables and styles; never redesign it.
2. Marathi text follows the office language rules below (own text only; text copied from a source stays exactly as in
   the source, never "corrected"):
   - Short sentences, one point each, a clear subject; respectful plural for persons and officers ("यांनी", "त्यांचे",
     never "त्याने / तिचे"); "श्रीमती", not "सौ."; one space after "श्री." / "श्रीमती".
   - Forms: "दि. 17.09.2026", "क्र. 108", ":-" (not ".:-"), "करून", "अनुसरून", "प्रारूप", "स्वरूप"; space after an
     abbreviation dot (अ.क्र. 23); no space around "-" or inside file / order numbers.
   - शुद्धलेखन: anusvara only where pronounced, plural oblique and respectful plural with it ("आपणांस", "यांना");
     "पद्धती", "बुद्धी", "मंत्रिमंडळ"; "न्यायाधीश", "अधीक्षक", "परीक्षा", "निरीक्षक"; "कोणता", "एखादा";
     "करण्यासाठी", "करण्याबाबत" (not "करणेसाठी / करणेबाबत"); "इत्यादी"; "वरिष्ठ", "कनिष्ठ", "जादा", "उद्धृत";
     "द्ध" never "ध्द" ("पद्धत", "शुद्धिपत्रक").
   - Marathi initials and designations ("ह. ना. आपटे", not "एच. एन. आपटे"); कोश terms, not English words ("Act" =
     "अधिनियम", "Rules" = "नियम", "Regulations" = "विनियम"); no literal English idioms.
   - One प्रयोग per sentence ("<अधिकारी> यांनी … सादर केले आहे." or "… सादर करण्यात आले आहे."); a passive verb agrees
     with its object ("माहिती … देण्यात यावी", "कागदपत्रे … यावीत").
   - Respect (owner 30.12.2026; GAD circular 20.11.2025; Manual of Office Procedures 2023 ch. 8 (11), 11.2): every person,
     officer, office-bearer and body in the respectful plural, verbs too ("सरपंच यांनी … सादर केले नाही", "ग्रामसेवक … उपस्थित होते");
     "मा." before a constitutional or elected office-holder where the office uses it; a request ends "… यावे / … यावी, ही विनंती".
     A lapse is stated as a fact about the record or the act, never about the person: "अभिलेख लेखापरीक्षणास उपलब्ध करून
     देण्यात आले नाहीत", not "लपवले"; "जादा प्रदान झाले", not "लाटले". No order in the singular ("कर", "दे"), no sarcasm, blame, threat, exclamation
     mark or spoken forms ("केलंय", "नाहीये"). Respect never softens a finding: the amount, the rule and the lapse stay complete.
   - Clear and brief: no long sentences, abruptness, repetition, superlatives or roundabout wording (Manual 11.2(1)).
   - Never: "दिसून येते", "असे दिसते", "माझ्या मते", "मला वाटते", "असे वाटते", "कदाचित", "बहुधा"; no commentary,
     theory or advice beyond the finding.
3. Numbers first: tables for figures (amounts, counts, periods); a few bullets for points; no theory or long prose.
4. PDF: made from the Word / Excel output with LibreOffice (`soffice --headless --convert-to pdf`) when both are asked,
   else built directly (anthropic pdf skill). DVOT-SurekhMR and Times New Roman are not installed in the cloud session:
   a PDF rendered there uses fallback fonts -> office_check WARN; write the warning "पडताळणी अपूर्ण — PDF: DVOT-SurekhMR /
   Times New Roman फॉन्ट उपलब्ध नसल्याने PDF पर्यायी फॉन्टमध्ये — Word/Excel फाइलवरून PDF पुन्हा तयार करावी, ही विनंती".

## 4. PPT (`pptx`)
1. A template given (pptx / ppt): its masters, layouts and order are used as they are.
2. Numbers first: one message per slide as its title, the figures in a table or chart, a few short
   bullets; no paragraphs of prose. Charts only from the figures in the inputs (each chart's figures also in a table or the
   workbook).
3. Logical colours by meaning, also for charts in Excel / Word: increase / surplus / complete = green, decrease / shortfall / pending = red, neutral =
   grey / dark blue; the same meaning keeps the same colour on every slide.

## 5. Fonts (decision 3, all office outputs)
- EXCEPTION: the objections file of tools/build_audit_objections.py keeps the auditor's format: Mangal 11, digits /
  English Calibri 11, left aligned (office_fonts / office_check recognise it; audit.md §1).
- Marathi / Devanagari text: DVOT-SurekhMR. English / Latin text: Times New Roman (the default font for English).
- Word: the common font rule (tools/font_rule.py; styles, headers, footers too): Marathi text (with its digits / punctuation) DVOT-SurekhMR on all four w:rFonts attributes; English text
  ascii = hAnsi = Times New Roman, cs = eastAsia = DVOT-SurekhMR (a mixed run is split); a digits-only run follows its
  paragraph (Times New Roman when the paragraph has no Devanagari).
- PPT: a:latin = Times New Roman, a:cs = DVOT-SurekhMR. Excel: a cell has one font — a cell with Devanagari text
  DVOT-SurekhMR, any other cell Times New Roman (theme latin / cs likewise).
- After building with any tool: `python3 tools/office_fonts.py <every output file>` (fixes fonts AND blanks metadata in
  place; a template's own fonts are normalised to this rule as well), then tools/office_check.py.

## 6. No AI trace, metadata (tools/clean_meta.py)
- No word in any output that shows automated or AI work (Claude, Anthropic, AI, LLM, GPT, Gemini, "मॉडेल", "स्वयंचलित",
  "प्रणालीने तयार", generated …), no working note ("TODO", "पडताळणी अपूर्ण", "इशारा"), no comments, no tracked changes,
  no "—" / "→" in own text, no URLs. Open points go ONLY into the run `warnings` and the summary.
- Metadata blank: title, subject, keywords, comments, category; author / last modified by = env DOC_AUTHOR or empty;
  Application an Office name. tools/office_fonts.py does this; office_check verifies it.

## 7. File names, language, summary (what an instruction means: §8)
- One file per asked output type unless the instruction asks for more; `original_name` = a meaningful Marathi (or the
  instruction's) name from the task, e.g. "जिल्हानिहाय_विवरण.xlsx"; the same name as the previous result on a correction
  run (it becomes the next version). No "Office_Output", "final", "v2", dates or ids in the name.
- Output language = the language of the template, else of the instruction; English only when the instruction or the
  template is English (then the same rules, English official style, Times New Roman).
- A later run on the same task = correction / continuation: start from the newest `office_output` files, change only
  what the instruction asks, keep everything else identical (same layout, same figures, same sources).
  Corrections come from the case's सुधारणा-चॅट on the page (audit-app/src/components/OfficeChat.tsx): when the
  instruction's first line is "बदल करायच्या फाइल्स: <name>, <name>", only those `office_output` files are changed
  (the rest of the line = the message); the other result files stay as they are and are not re-delivered unless the
  instruction asks. No such line = decide the files from the instruction.
- Run summary (≤ 2000 chars, Marathi): what was produced (file names, sheets / slides, key totals as numbers), or the
  answer itself for `outputs` [], each figure with its source in brackets; then the count of open points. Never a
  figure in the summary that is not in an input or computed by a formula from them.

## 8. What a typed or spoken instruction means (owner 30.12.2026)
The auditor dictates changes in the सुधारणा-चॅट and the विशेष सूचना. Do what is MEANT; the words of the instruction are never
written into the file. "टेबल" = draw a real table there, not the word "टेबल".
1. Write each demand as a row in the run's work folder before touching the file: place (objection no., point, passage) ->
   action -> size / content -> done.
2. Words of action (Marathi, English and mixed forms mean the same):
| Said | Do |
|---|---|
| टेबल, तक्ता, सारणी, आराखडा, चौकट | a real Word table (builder: `{"table": [[…], …]}` in `tapshil`; inside a point = `abhipray` entry `[text, {"table": …}, text]`) |
| रो, ओळ, आडवी ओळ / कॉलम, रकाना, स्तंभ, उभा | rows / columns. "4 रो 3 कॉलम" = exactly 4 rows in all, the heading row included, and 3 columns; "हेडिंग सोडून 4 रो" = 5 |
| रो / कॉलम वाढवा, जोडा, ॲड; वगळा, डिलीट | change THAT table; its other cells stay |
| बेरीज, एकूण, टोटल | a last row with the computed total |
| माहिती भरा, यात … लिहा | the cells filled from the record |
| नवीन परिच्छेद / मुद्दा / ओळ, पुढे, खाली, वर | a new paragraph / point / line at that place; points renumbered by the builder |
| एकत्र करा, वेगळे करा, क्रम बदला, थोडक्यात, सविस्तर | the edit itself; no fact, figure or provision lost or added |
| स्वल्पविराम, पूर्णविराम, कंस, अवतरण चिन्ह (said while dictating a text) | the sign |
3. "काढा" has two meanings. "टेबल / आराखडा काढा", "तयार करा", "बनवा" where the place has no table = draw it. "काढून टाका", "वगळा",
   "नको", "डिलीट" = remove. "टेबल काढा" where a table already stands: the rest of the sentence decides (size or headings given
   = redraw it so); still open -> keep the old one, warning.
4. Size not said: the columns the matter needs (heading row, अ.क्र. first when there are several items). Headings said = used
   as said. The data has more items than the rows asked -> the asked size is kept for the items named, or, when that would
   drop a fact, the rows grow and the summary says so.
5. Cells come only from the record: a value it lacks = "____" + a warning. An empty table asked for ("रिकामा") stays empty.
   Existing prose moved into a table is not repeated beside it.
6. Misheard words: read the sentence with the case at hand (names, amounts and numbers checked against the documents; "रो" /
   "रोड", "कलम" / "कॉलम", "टेबल" / "ठेवल"). Two readings that change the result -> the likelier one + a warning naming both.
7. The format's font, size and alignment hold for every table (audit.md §1). A demand it has no place for (colour, bold) ->
   warning, not a silent change.
8. Before delivery render the changed pages and look: table present at the asked place, rows x columns counted, text not cut,
   nothing else changed. The summary names each change: "आक्षेप क्र. 3, मुद्दा 2: 4 रो व 3 कॉलमचा टेबल जोडला".
