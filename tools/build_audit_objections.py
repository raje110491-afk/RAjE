#!/usr/bin/env python3
"""build_audit_objections.py SPEC.json OUT.docx [--marathi-digits] — the Word file of audit objections (लेखापरीक्षा
आक्षेप) of the लेखापरीक्षण कक्ष page (docs/WORKER.md, binding method tools/work_rules/audit.md).

Layout follows the LFA Maharashtra audit report (sample: "LFA Audit Report Achalpur Municipal Council 2019-20.pdf",
library/sthanik_nidhi_lekhapariksha/03_lekhapariksha_ahwal/sansthanik/, pdf pages 20-21 and 44-48):
page header "<संस्था>, <वर्ष>", footer "[N]"; per objection: number + title (bold italic), लेखापरीक्षण वर्ष,
अनियमितता संख्या, लेखा शीर्ष, अनियमितता कलम (Maharashtra Local Fund Audit Act 1930 s. 9 (a)-(d): "9अ" … "9ड"),
गुंतलेली / आक्षेपाधीन / वसूलपात्र रक्कम, a boxed summary, the facts (वस्तुस्थिती) with tables, the provisions quoted
with their source, "वरील बाबत लेखापरीक्षणाचे अभिप्राय खालीलप्रमाणे आहेत." + numbered points, the amount working and
the records whose production would settle the objection. Finance Dept GR स्थानिले-2023/प्र.क्र.49/कोषा प्रशा-4,
dt. 24.08.2023 para 8.3 (02_shasan_nirnay, pdf p. 8) forbids directions such as "पूर्तता करावी", "खुलासा करावा",
"जबाबदारी निश्चित करावी" in an objection para, so the builder adds NO closing direction (the 2021 Achalpur sample's
"उपरोक्त अभिप्रायांची अनुपालनासह पूर्तता करावी." predates that GR); para 6.4 of the same GR requires the dated half
margin memo (अर्ध समास ज्ञापन) number in every para -> field "hmm".

SPEC (JSON; "____" is allowed for any value the record does not give — never invent one):
{
  "sanstha":        str,   required  body name, e.g. "ग्रामपंचायत नमुना"
  "prakar":         str,   required  gp | ps | zp | np | npr (ग्रामपंचायत / पंचायत समिती / जिल्हा परिषद / नगरपंचायत /
                                     नगरपरिषद) — printed as its Marathi name when "sanstha" does not already carry it
  "taluka":         str,   optional
  "jilha":          str,   optional
  "vittiya_varsh":  str,   required  "2024-25" or "2024-2025"
  "lekhaparikshak": str | {"nav": str, "padnam": str}   optional  signature block at the end
  "karyalay":       str,   optional  e.g. "स्थानिक निधी लेखापरीक्षा कार्यालय, अमरावती" (cover line)
  "summary_table":  bool,  default true  the objections summary table after the cover block
  "objections": [ {                                   required, at least one
      "kramank":      int | str, required
      "shirshak":     str,       required  title, ends without "बाबत" being forced
      "kalam":        str,       optional  "9अ" | "9ब" | "9क" | "9ड" (LFA Act s. 9; ड = Part II other irregularities)
      "lekha_shirsh": str,       optional  e.g. "ग्रामपंचायत निधी" / "15 वा वित्त आयोग"
      "aniyamitata_sankhya": int, optional  default = number of "truti" points
      "hmm":          {"kramank": str, "dinank": str}, optional  dated half margin memo; printed as "अर्ध समास
                                   ज्ञापन क्र. … दि. …" ("____" when the auditor has not issued it yet)
      "saransh":      str,       optional  boxed one-paragraph summary of the irregularity
      "vastusthiti":  str | [block], required  facts; block = str (paragraph) | {"table": [[hdr...], [row...] ...]}
                                   | {"bullets": [str, ...]} — each fact with its document + page, e.g.
                                   "(मोजमाप पुस्तिका क्र. 12, पृ. 34)"
      "tartud": [ {"text": str, "source": str} ],  provisions: verbatim quote + exact source (code / rule / form no.,
                                   GR no. + date + para, page). source "____" when it could not be located.
      "truti":        str | [str], required  the deficiencies, one per point (printed as 1., 2., …)
      "rakkam": {                optional
          "guntleli":     number | "____",   amount involved (गुंतलेली रक्कम)
          "aakshepadhin": number | "____",   amount under objection
          "vasulpatra":   number | "____",   recoverable amount
          "hishob": str | [str] | [[label, number], ...]  the arithmetic: lines, or rows whose amounts are summed by
                                   the builder ("एकूण"); a mismatch between that total and vasulpatra (or, when
                                   vasulpatra is 0 / absent, aakshepadhin) is reported on stderr and exits 3
      },
      "purtata":      str | [str], optional  the records / amounts whose production or credit would settle the
                                   objection, as nouns (e.g. "मूळ रॉयल्टी पास, रु. 3,000") — never a direction
                                   (GR 24.08.2023 para 8.3); printed under "अनुपालनासाठी आवश्यक अभिलेख"
  } ],
  "closing_line":   str,   optional  a closing line after every objection, only when the auditor's office asks for one
}
Amounts print as "रु. 2,71,275/-" (Indian grouping; paise kept when given). Digits stay English as in the LFA reports
unless --marathi-digits. After building: tools/clean_meta.clean_docx (blank metadata + the common font rule of
tools/font_rule.py: Marathi DVOT-SurekhMR, English Times New Roman) and tools/office_fonts.fix_file (styles / docDefaults),
so tools/office_check.py passes. Exit 0 ok, 2 bad spec, 3 amount working does not add up (file still written).
"""
import json
import os
import re
import sys

from docx import Document
from docx.enum.section import WD_ORIENT  # noqa: F401 — portrait (default)
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

FONT = "DVOT-SurekhMR"
SIZE = 13
PRAKAR = {"gp": "ग्रामपंचायत", "ps": "पंचायत समिती", "zp": "जिल्हा परिषद", "np": "नगरपंचायत", "npr": "नगरपरिषद"}
KALAM = {"9अ": "कलम 9 (अ)", "9ब": "कलम 9 (ब)", "9क": "कलम 9 (क)", "9ड": "कलम 9 (ड)"}
DIRECTIVES = ("मान्यता घ्यावी", "खात्री पटवावी", "पूर्तता करावी", "स्पष्टता करावी", "खुलासा करावा", "प्रयोजन स्पष्ट करावे",
              "जबाबदारी निश्चित करावी", "प्रशासकीय कार्यवाही करावी")  # GR 24.08.2023 para 8.3
BLANK = "____"


class SpecError(Exception):
    pass


def money(v):
    """Indian grouping: 271275 -> '2,71,275'; 1234.5 -> '1,234.50'; '____' / None -> '____'."""
    if v is None or v == "" or v == BLANK:
        return BLANK
    if isinstance(v, str):
        s = v.replace(",", "").strip()
        if not re.fullmatch(r"-?\d+(\.\d+)?", s):
            return v
        v = float(s) if "." in s else int(s)
    neg = v < 0
    v = abs(v)
    whole = int(v)
    frac = round(v - whole, 2)
    s = str(whole)
    if len(s) > 3:
        head, tail = s[:-3], s[-3:]
        head = re.sub(r"(\d)(?=(\d\d)+$)", r"\1,", head)
        s = head + "," + tail
    if frac:
        s += f"{frac:.2f}"[1:]
    return ("-" if neg else "") + s


def rs(v):
    m = money(v)
    return m if m == BLANK else f"रु. {m}/-"


def num(v):
    if isinstance(v, (int, float)):
        return v
    if isinstance(v, str) and re.fullmatch(r"-?\d+(\.\d+)?", v.replace(",", "").strip()):
        s = v.replace(",", "").strip()
        return float(s) if "." in s else int(s)
    return None


def as_list(v):
    if v is None:
        return []
    return v if isinstance(v, list) else [v]


def set_run_font(run, bold=None, italic=None, size=SIZE):
    run.font.name = FONT
    run.font.size = Pt(size)
    rpr = run._element.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts")
        rpr.insert(0, rf)
    for a in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rf.set(qn(a), FONT)
    szcs = OxmlElement("w:szCs")
    szcs.set(qn("w:val"), str(size * 2))
    rpr.append(szcs)
    if bold is not None:
        run.bold = bold
        if bold:
            rpr.append(OxmlElement("w:bCs"))
    if italic is not None:
        run.italic = italic
        if italic:
            rpr.append(OxmlElement("w:iCs"))
    return run


def para(doc_or_cell, text="", bold=False, italic=False, size=SIZE, align=None, space_after=4, indent_cm=None,
         first_line_cm=None, keep_next=False):
    p = doc_or_cell.add_paragraph()
    if text:
        set_run_font(p.add_run(text), bold=bold, italic=italic, size=size)
    pf = p.paragraph_format
    pf.space_after = Pt(space_after)
    pf.space_before = Pt(0)
    pf.line_spacing = 1.15
    if align == "center":
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    elif align == "right":
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    elif align == "justify":
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    if indent_cm is not None:
        pf.left_indent = Cm(indent_cm)
    if first_line_cm is not None:
        pf.first_line_indent = Cm(first_line_cm)
    if keep_next:
        pf.keep_with_next = True
    return p


def label_value(doc, label, value, italic=False):
    p = para(doc, space_after=1)
    set_run_font(p.add_run(f"{label} : "), bold=True, italic=italic)
    set_run_font(p.add_run(str(value)), italic=italic)
    return p


def cell_borders(table):
    tbl = table._tbl
    tblPr = tbl.tblPr
    b = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{edge}")
        e.set(qn("w:val"), "single")
        e.set(qn("w:sz"), "4")
        e.set(qn("w:space"), "0")
        e.set(qn("w:color"), "000000")
        b.append(e)
    tblPr.append(b)


def table(doc, rows, header=True, bold_last=False, widths=None, align_num=True):
    if not rows:
        return None
    ncol = max(len(r) for r in rows)
    t = doc.add_table(rows=0, cols=ncol)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    cell_borders(t)
    for i, r in enumerate(rows):
        cells = t.add_row().cells
        for j in range(ncol):
            v = r[j] if j < len(r) else ""
            txt = money(v) if isinstance(v, (int, float)) else str(v)
            c = cells[j]
            c.paragraphs[0].text = ""
            p = c.paragraphs[0]
            set_run_font(p.add_run(txt), bold=(header and i == 0) or (bold_last and i == len(rows) - 1), size=SIZE - 1)
            p.paragraph_format.space_after = Pt(0)
            if (header and i == 0):
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            elif j == 0 and re.fullmatch(r"\d{1,3}", txt or "x"):
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            elif align_num and (isinstance(v, (int, float)) or re.fullmatch(r"[\d,./-]+", txt or "x")):
                p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        if header and i == 0:
            trPr = t.rows[i]._tr.get_or_add_trPr()
            th = OxmlElement("w:tblHeader")
            trPr.append(th)
    if widths:
        t.autofit = False
        tblPr = t._tbl.tblPr
        lay = OxmlElement("w:tblLayout")
        lay.set(qn("w:type"), "fixed")
        tblPr.append(lay)
        grid = t._tbl.tblGrid
        for j, gc in enumerate(grid.findall(qn("w:gridCol"))):
            if j < len(widths):
                gc.set(qn("w:w"), str(int(widths[j] * 567)))
        for row in t.rows:
            for j, wcm in enumerate(widths[:ncol]):
                row.cells[j].width = Cm(wcm)
    para(doc, space_after=2)
    return t


def box(doc, text):
    t = doc.add_table(rows=1, cols=1)
    cell_borders(t)
    c = t.rows[0].cells[0]
    p = c.paragraphs[0]
    set_run_font(p.add_run(text))
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    para(doc, space_after=2)


def page_number_footer(section):
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run_font(p.add_run("["), size=SIZE - 2)
    r = p.add_run()
    set_run_font(r, size=SIZE - 2)
    for kind, txt in (("begin", None), (None, " PAGE "), ("end", None)):
        if kind:
            f = OxmlElement("w:fldChar")
            f.set(qn("w:fldCharType"), kind)
            r._element.append(f)
        else:
            it = OxmlElement("w:instrText")
            it.set(qn("xml:space"), "preserve")
            it.text = txt
            r._element.append(it)
    set_run_font(p.add_run("]"), size=SIZE - 2)


def validate(spec):
    errs = []
    for k in ("sanstha", "prakar", "vittiya_varsh", "objections"):
        if not spec.get(k):
            errs.append(f"'{k}' missing")
    if spec.get("prakar") and spec["prakar"] not in PRAKAR:
        errs.append(f"prakar '{spec['prakar']}' not one of {sorted(PRAKAR)}")
    for i, o in enumerate(as_list(spec.get("objections"))):
        for k in ("kramank", "shirshak", "vastusthiti", "truti"):
            if o.get(k) in (None, "", []):
                errs.append(f"objection {i + 1}: '{k}' missing")
        text = json.dumps({k: v for k, v in o.items() if k != "tartud"}, ensure_ascii=False)  # quotes stay verbatim
        for d in DIRECTIVES:
            if d in text:
                errs.append(f"objection {i + 1}: direction '{d}' (GR 24.08.2023 para 8.3 forbids it in an objection)")
        if o.get("kalam") and o["kalam"] not in KALAM:
            errs.append(f"objection {i + 1}: kalam '{o['kalam']}' not one of {sorted(KALAM)}")
        for j, t in enumerate(as_list(o.get("tartud"))):
            if not isinstance(t, dict) or not t.get("text") or not t.get("source"):
                errs.append(f"objection {i + 1}: tartud {j + 1} needs text and source ('____' when not located)")
    if errs:
        raise SpecError("; ".join(errs))


def hishob_check(o):
    """Sum of [label, amount] rows vs vasulpatra / aakshepadhin -> (rows_with_total | None, problem | None)."""
    r = o.get("rakkam") or {}
    h = r.get("hishob")
    if not isinstance(h, list) or not h or not all(isinstance(x, list) and len(x) == 2 for x in h):
        return None, None
    vals = [num(x[1]) for x in h]
    if any(v is None for v in vals):
        return [[x[0], x[1]] for x in h], None
    total = round(sum(vals), 2)
    target = num(r.get("vasulpatra")) or num(r.get("aakshepadhin"))
    prob = None
    if target is not None and abs(total - target) > 0.005:
        prob = f"objection {o.get('kramank')}: hishob total {total} != {target}"
    return [["तपशील", "रक्कम (रु.)"]] + [[x[0], num(x[1])] for x in h] + [["एकूण", total]], prob


def build(spec, out, marathi_digits=False):
    validate(spec)
    problems = []
    doc = Document()
    sec = doc.sections[0]
    sec.page_height, sec.page_width = Cm(29.7), Cm(21.0)
    sec.left_margin = sec.right_margin = Cm(2.2)
    sec.top_margin, sec.bottom_margin = Cm(2.0), Cm(2.0)
    st = doc.styles["Normal"]
    st.font.name = FONT
    st.font.size = Pt(SIZE)

    name = spec["sanstha"]
    pk = PRAKAR[spec["prakar"]]
    if pk not in name:
        name = f"{pk} {name}"
    fy = spec["vittiya_varsh"]
    hp = sec.header.paragraphs[0]
    set_run_font(hp.add_run(f"{name}, {fy}"), size=SIZE - 1)
    page_number_footer(sec)

    # cover block
    para(doc, name, bold=True, size=SIZE + 3, align="center", space_after=2)
    place = ", ".join(x for x in (f"ता. {spec['taluka']}" if spec.get("taluka") else "",
                                  f"जि. {spec['jilha']}" if spec.get("jilha") else "") if x)
    if place:
        para(doc, place, align="center", space_after=2)
    para(doc, f"लेखापरीक्षण आक्षेप, वित्तीय वर्ष {fy}", bold=True, size=SIZE + 1, align="center", space_after=2)
    if spec.get("karyalay"):
        para(doc, spec["karyalay"], align="center", space_after=8)
    else:
        para(doc, space_after=6)

    objs = as_list(spec["objections"])
    if spec.get("summary_table", True):
        para(doc, "आक्षेपांचा गोषवारा", bold=True, space_after=2, keep_next=True)
        rows = [["अ.क्र.", "आक्षेपाचे शीर्षक", "कलम", "आक्षेपाधीन रक्कम (रु.)", "वसूलपात्र रक्कम (रु.)"]]
        ta = tv = 0
        blank_a = blank_v = False
        for o in objs:
            r = o.get("rakkam") or {}
            a, v = num(r.get("aakshepadhin")), num(r.get("vasulpatra"))
            rows.append([str(o["kramank"]), o["shirshak"], KALAM.get(o.get("kalam"), "").replace("कलम ", ""),
                         a if a is not None else (r.get("aakshepadhin") or BLANK),
                         v if v is not None else (r.get("vasulpatra") or BLANK)])
            if a is None:
                blank_a = blank_a or bool(r.get("aakshepadhin"))
            else:
                ta += a
            if v is None:
                blank_v = blank_v or bool(r.get("vasulpatra"))
            else:
                tv += v
        rows.append(["", "एकूण", "", round(ta, 2), round(tv, 2)])
        table(doc, rows, bold_last=True, widths=[1.5, 8.3, 1.6, 2.6, 2.6])
        if blank_a or blank_v:
            problems.append("summary: some amounts are '____' — totals cover the known amounts only")

    for o in objs:
        doc.add_paragraph().paragraph_format.space_after = Pt(2)
        para(doc, f"{o['kramank']}    {o['shirshak']}", bold=True, italic=True, size=SIZE + 1, space_after=6,
             keep_next=True)
        truti = [t for t in as_list(o.get("truti")) if t]
        label_value(doc, "लेखापरीक्षण वर्ष", fy)
        label_value(doc, "अनियमितता संख्या", o.get("aniyamitata_sankhya") or len(truti))
        hm = o.get("hmm")
        if hm:
            label_value(doc, "अर्ध समास ज्ञापन", f"क्र. {hm.get('kramank') or BLANK}, दि. {hm.get('dinank') or BLANK}")
        if o.get("lekha_shirsh"):
            label_value(doc, "लेखा शीर्ष", o["lekha_shirsh"], italic=True)
        if o.get("kalam"):
            label_value(doc, "अनियमितता कलम", o["kalam"], italic=True)
        r = o.get("rakkam") or {}
        for key, lab in (("guntleli", "गुंतलेली रक्कम"), ("aakshepadhin", "आक्षेपाधीन रक्कम"),
                         ("vasulpatra", "वसूलपात्र रक्कम")):
            if key in r and r[key] not in (None, ""):
                label_value(doc, lab, rs(r[key]))
        para(doc, space_after=2)
        if o.get("saransh"):
            box(doc, o["saransh"])

        para(doc, "वस्तुस्थिती", bold=True, space_after=2, keep_next=True)
        for b in as_list(o["vastusthiti"]):
            if isinstance(b, dict) and "table" in b:
                table(doc, b["table"], bold_last=bool(b.get("bold_last")))
            elif isinstance(b, dict) and "bullets" in b:
                for k, x in enumerate(b["bullets"], 1):
                    para(doc, f"({k}) {x}", align="justify", indent_cm=0.8, space_after=2)
            else:
                para(doc, str(b), align="justify", first_line_cm=1.0)

        tart = as_list(o.get("tartud"))
        if tart:
            para(doc, "नियम / तरतूद", bold=True, space_after=2, keep_next=True)
            for k, t in enumerate(tart, 1):
                p = para(doc, align="justify", indent_cm=0.5, space_after=3)
                set_run_font(p.add_run(f"({k}) “{t['text']}”"))
                set_run_font(p.add_run(f" ({t['source']})"), italic=True)
                if t["source"].strip() == BLANK:
                    problems.append(f"objection {o['kramank']}: provision {k} source '____'")

        para(doc, "वरील बाबत लेखापरीक्षणाचे अभिप्राय खालीलप्रमाणे आहेत.", space_after=3, keep_next=True)
        for k, x in enumerate(truti, 1):
            para(doc, f"{k}. {x}", align="justify", indent_cm=0.6, first_line_cm=-0.6, space_after=3)

        h = r.get("hishob")
        if h:
            para(doc, "रकमेचा हिशोब", bold=True, space_after=2, keep_next=True)
            rows, prob = hishob_check(o)
            if prob:
                problems.append(prob)
            if rows and rows[0] == ["तपशील", "रक्कम (रु.)"]:
                table(doc, rows, bold_last=True, widths=[11.0, 4.0])
            elif rows:
                table(doc, [["तपशील", "रक्कम (रु.)"]] + rows, widths=[11.0, 4.0])
            else:
                for x in as_list(h):
                    para(doc, str(x), align="justify", indent_cm=0.5, space_after=2)

        purt = [x for x in as_list(o.get("purtata")) if x]
        if purt:
            para(doc, "अनुपालनासाठी आवश्यक अभिलेख", bold=True, space_after=2, keep_next=True)
            for k, x in enumerate(purt, 1):
                para(doc, f"({k}) {x}" if len(purt) > 1 else x, align="justify", indent_cm=0.5, space_after=2)
        if spec.get("closing_line"):
            para(doc, spec["closing_line"], space_after=8)
        else:
            para(doc, space_after=6)

    lp = spec.get("lekhaparikshak")
    if lp:
        nav, pad = (lp.get("nav", ""), lp.get("padnam", "")) if isinstance(lp, dict) else (lp, "")
        para(doc, space_after=18)
        para(doc, f"( {nav} )", align="right", space_after=0)
        if pad:
            para(doc, pad, align="right", space_after=0)
        if spec.get("karyalay"):
            para(doc, spec["karyalay"], align="right", space_after=0)

    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    doc.save(out)
    import clean_meta
    clean_meta.clean_docx(out)
    try:
        import office_fonts
        office_fonts.fix_file(out)
    except Exception as e:  # noqa: BLE001 — fonts already set by clean_meta; report only
        problems.append(f"office_fonts: {e}")
    if marathi_digits:
        import marathi_digits
        marathi_digits.marathi_digits_docx(out)
    return problems


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    if len(args) != 2:
        print(__doc__)
        return 2
    try:
        spec = json.load(open(args[0], encoding="utf-8"))
        problems = build(spec, args[1], marathi_digits="--marathi-digits" in argv)
    except (SpecError, json.JSONDecodeError) as e:
        print(f"SPEC ERROR: {e}", file=sys.stderr)
        return 2
    for p in problems:
        print(f"WARN: {p}", file=sys.stderr)
    print(f"OK {args[1]}")
    return 3 if any("hishob total" in p for p in problems) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
