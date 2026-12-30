#!/usr/bin/env python3
"""build_audit_objections.py SPEC.json OUT.docx — the Word file of audit objections (लेखापरीक्षा आक्षेप), in the ONE
format the auditor gave on 29.12.2026 ("2024-2025_607_28192.doc", LFA Amravati, ग्रामीण पाणी पुरवठा विभाग, 28
objections). Owner: "font, size, justification as it is, in every proposal; this format continues; nothing of your own".

Every objection = exactly these six tables, in this order, an empty paragraph after each, nothing else in the file (no
cover, title, header, footer, page number, summary table, provision heading, closing line or signature):
  1 क्रमांक + शीर्षक; योजना संकेतांक / योजनेचे नाव; शाखा संकेतांक, लेखा शिर्ष, निधीचा स्त्रोत, कलम, एकूण अनियमितता, गुंतलेली रक्कम
  2 आक्षेपाधीन / वसूलपात्र / तात्पुरती अमान्य / अंतिम अमान्य रक्कम
  3 सारांश = the title again (28 of 28 in the format)
  4 the detail in one cell: opening paragraph(s) + particulars tables, then ONE paragraph "यावर लेखापरीक्षणाचे
    अभिप्राय खालील प्रमाणे आहेत." with the numbered points on new lines
  5 अर्ध समास क्र., दिनांक, लेप. वर्ष पासून / पर्यंत, ऑडीट कार्यालय संकेतांक
  6 लेखा परीक्षकाचा संकेतांक
Measured from the format: Letter page, 1 inch margins; Devanagari Mangal 11, digits / English Calibri 11; not bold; left
aligned (the format sets no justification); 10 pt after, line 1.15; "outset" borders; cells centred vertically;
English digits (Devanagari digits in the spec are converted).

SPEC (JSON; "____" = not in the record — never invent a value, a code least of all):
{ "varsh": "2024-2025",                 required (yyyy-yyyy+1; "2024-25" is widened)
  "audit_karyalay": str,                ऑडीट कार्यालय संकेतांक           (default "____")
  "lekhaparikshak": str,                "संकेतांक - नाव"                  (default "____")
  "shakha": str,                        शाखा संकेतांक for all objections  (default "____")
  "objections": [ {
      "kramank": int, "shirshak": str,                         required
      "yojana_sanketank": str, "yojana_nav": str, "shakha": str, "lekha_shirsh": str, "nidhi_strot": str,
      "kalam": "9अ" | "9ब" | "9क" | "9ड",                      required (LFA Act 1930 s. 9)
      "guntleli": number | "____",                             required
      "aakshepadhin" | "vasulpatra" | "tatpurti" | "antim": number | "____"   (default 0, as in the format)
      "tapshil": [ str | {"table": [[cell, …], …]} ],          required; opening text and particulars tables
      "abhipray_lead": str,                                    default "यावर लेखापरीक्षणाचे अभिप्राय खालील प्रमाणे आहेत."
      "abhipray": [str | [str, {"table": …}, …], …],           required; one entry per point, without its number. A list =
                                                               a point with a table inside it, ONLY when the auditor asked
                                                               for a table there (office.md §8); it starts with its text
      "sources": [str, …],                                     NOT printed: per point, provision source + document page
      "hishob": [[label, number], …],                          NOT printed: must add up to vasulpatra, else aakshepadhin
      "hmm": {"kramank": str, "dinank": "dd/mm/yyyy"},         default "____"
      "varsh_pasun": str, "varsh_paryant": str } ] }           default "varsh"
एकूण अनियमितता is counted from "abhipray". Exit 0 ok, 2 bad spec, 3 hishob does not add up (file still written)."""
import json
import os
import re
import sys

from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt, Twips

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

DEVA, LATIN, SIZE = "Mangal", "Calibri", 11
STYLE_MARK = "LekhaparikshaAakshep"   # style id that tells office_fonts / office_check: this format's own fonts
KALAM = ("9अ", "9ब", "9क", "9ड")
LEAD = "यावर लेखापरीक्षणाचे अभिप्राय खालील प्रमाणे आहेत."
BLANK = "____"
WIDTH = 9390
DIRECTIVES = ("मान्यता घ्यावी", "खात्री पटवावी", "पूर्तता करावी", "स्पष्टता करावी", "खुलासा करावा", "प्रयोजन स्पष्ट करावे",
              "जबाबदारी निश्चित करावी", "प्रशासकीय कार्यवाही करावी")  # GR 24.08.2023 para 8.3
NOTES = re.compile(r"पीडीएफ|LIB/|library/|\.pdf|पडताळणी\s+अपूर्ण|पृ\.|पृष्ठ\s*(?:क्र\S*\s*)?[0-9०-९]|संदर्भ\s*क्र|संदर्भीय", re.I)
# owner 29.12.2026: no page number, no reference to a noting or a "संदर्भ क्र." anywhere in an objection
NOTING = re.compile(r"टिप्पणी")
DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")
DEVA_RUN = re.compile(r"[\u0900-\u097F\u200c\u200d]+")


class SpecError(Exception):
    pass


def num(v):
    s = str(v).translate(DIGITS).replace(",", "").strip()
    return (float(s) if "." in s else int(s)) if re.fullmatch(r"-?\d+(\.\d+)?", s) else None


def amount(v, default=BLANK):
    """The format prints plain figures: 1592251, 0."""
    if v in (None, ""):
        return str(default)
    n = num(v)
    if n is None:
        return str(v)
    return f"{n:.2f}" if isinstance(n, float) and n != int(n) else str(int(n))


def year(v):
    v = str(v or "").translate(DIGITS).strip()
    m = re.fullmatch(r"(\d{4})-(\d{2})", v)
    return f"{m.group(1)}-{int(m.group(1)) + 1}" if m else v or BLANK


def el(tag, **attrs):
    e = OxmlElement(tag)
    for k, v in attrs.items():
        e.set(qn(f"w:{k}"), str(v))
    return e


def add_text(p, text):
    """Mangal for Devanagari, the default Calibri for the rest, as in the format; new line = line break."""
    text = str(text).translate(DIGITS)
    for i, line in enumerate(text.split("\n")):
        if i:
            p.add_run().add_break()
        pos = 0
        for m in list(DEVA_RUN.finditer(line)) + [None]:
            plain = line[pos:m.start() if m else len(line)]
            if plain:
                p.add_run(plain)
            if m:
                r = p.add_run(m.group(0))
                r._element.get_or_add_rPr().insert(0, el("w:rFonts", ascii=DEVA, hAnsi=DEVA, cs=DEVA))
                pos = m.end()


def borders(tag, val="outset", color="000000"):
    b = el(tag)
    for edge in ("top", "left", "bottom", "right"):
        b.append(el(f"w:{edge}", val=val, sz=6, space=0, color=color))
    return b


def table(host, rows, grid, inner=False):
    """rows = [[(text, span), …]]; grid = column widths in twips."""
    t = host.add_table(rows=0, cols=len(grid)) if not inner else host.add_table(rows=0, cols=len(grid))
    pr = t._tbl.tblPr
    for c in list(pr):
        pr.remove(c)
    pr.append(el("w:tblW", w=0, type="auto"))
    pr.append(borders("w:tblBorders", "single" if inner else "outset"))
    mar = el("w:tblCellMar")
    for edge in ("top", "left", "bottom", "right"):
        mar.append(el(f"w:{edge}", w=15, type="dxa"))
    pr.append(mar)
    pr.append(el("w:tblLook", val="04A0"))
    for gc, wd in zip(t._tbl.tblGrid.findall(qn("w:gridCol")), grid):
        gc.set(qn("w:w"), str(wd))
    for row in rows:
        tr = el("w:tr")
        t._tbl.append(tr)
        at = 0
        for text, span in row:
            tc = el("w:tc")
            tp = el("w:tcPr")
            tp.append(el("w:tcW", w=sum(grid[at:at + span]), type="dxa"))
            if span > 1:
                tp.append(el("w:gridSpan", val=span))
            tp.append(borders("w:tcBorders", color="auto" if inner else "000000"))
            tp.append(el("w:vAlign", val="center"))
            tc.append(tp)
            tc.append(el("w:p"))
            tr.append(tc)
            at += span
            if text is not None:
                from docx.table import _Cell
                add_text(_Cell(tc, t).paragraphs[0], text)
    return t


def cells(*texts):
    return [(x, 1) for x in texts]


def widths(rows, total=WIDTH - 60):
    """Column widths of a particulars table from its text (a label column stays readable, every column >= 700)."""
    n = max(len(r) for r in rows)
    need = [max(min(max(len(str(r[j])) if j < len(r) else 0 for r in rows), 45), 5) for j in range(n)]
    low = min(700, total // n)
    out = [low + int((total - low * n) * x / sum(need)) for x in need]
    out[-1] += total - sum(out)
    return out


def detail(cell, o):
    first = [cell.paragraphs[0]]

    def para(text):
        p = first.pop() if first else cell.add_paragraph()
        add_text(p, text)

    def put(b):
        if isinstance(b, dict):
            if first:
                first.pop()._element.getparent().remove(cell.paragraphs[0]._element)
            rows = b["table"]
            n = max(len(r) for r in rows)
            table(cell, [cells(*[x if x is not None else "" for x in list(r) + [""] * (n - len(r))]) for r in rows],
                  widths(rows), inner=True)
            # python-docx adds an empty paragraph after a nested table; the format has none before the next text
            last = cell._tc[-1]
            if last.tag == qn("w:p") and not "".join(last.itertext()):
                cell._tc.remove(last)
        else:
            para(b)
    for b in o["tapshil"]:
        put(b)
    lines = [o.get("abhipray_lead") or LEAD]   # one paragraph, broken only where a point holds a table
    for k, x in enumerate(o["abhipray"], 1):
        head, *rest = [x] if isinstance(x, str) else x
        lines.append(f"{k}. {re.sub(r'^\s*[0-9०-९]+\s*[.)]\s*', '', head)}")
        for b in rest:
            if isinstance(b, dict):
                if lines:
                    para("\n".join(lines))
                    lines = []
                put(b)
            else:
                lines.append(b)
    if lines:
        para("\n".join(lines))
    elif cell._tc[-1].tag != qn("w:p"):
        cell.add_paragraph()   # Word needs a paragraph at the end of a cell


def validate(spec):
    errs = []
    if not re.fullmatch(r"\d{4}-\d{4}|____", year(spec.get("varsh"))):
        errs.append("'varsh' must be yyyy-yyyy (e.g. 2024-2025) or ____")
    objs = spec.get("objections")
    if not isinstance(objs, list) or not objs:
        raise SpecError("; ".join(errs + ["'objections' missing"]))
    known = {"kramank", "shirshak", "yojana_sanketank", "yojana_nav", "shakha", "lekha_shirsh", "nidhi_strot", "kalam",
             "guntleli", "aakshepadhin", "vasulpatra", "tatpurti", "antim", "tapshil", "abhipray_lead", "abhipray",
             "sources", "hishob", "hmm", "varsh_pasun", "varsh_paryant"}
    for i, o in enumerate(objs, 1):
        for k in ("kramank", "shirshak", "kalam", "guntleli", "tapshil", "abhipray"):
            if o.get(k) in (None, "", []):
                errs.append(f"objection {i}: '{k}' missing")
        for k in set(o) - known:
            errs.append(f"objection {i}: unknown field '{k}' (the format has no place for it)")
        if o.get("kalam") and o["kalam"] not in KALAM:
            errs.append(f"objection {i}: kalam '{o['kalam']}' not one of {KALAM}")
        for k in ("tapshil", "abhipray"):
            if o.get(k) and not isinstance(o[k], list):
                errs.append(f"objection {i}: '{k}' must be a list")
        pts = o["abhipray"] if isinstance(o.get("abhipray"), list) else []
        inner = [b for x in pts if isinstance(x, list) for b in x[1:]]
        for b in list(o.get("tapshil") or []) + inner:
            if isinstance(b, dict) and not (isinstance(b.get("table"), list) and b["table"] and all(isinstance(r, list) and r for r in b["table"])):
                errs.append(f"objection {i}: a table needs rows (a list of cell lists)")
        texts = [x[0] if isinstance(x, list) and x else x for x in pts] + [b for b in inner if not isinstance(b, dict)]
        if any(not isinstance(x, str) or not x.strip() for x in texts):
            errs.append(f"objection {i}: an empty abhipray point")
        shown = json.dumps({k: v for k, v in o.items() if k not in ("sources", "hishob")}, ensure_ascii=False)
        own = re.sub(r"“[^”]*”", "", shown)   # quotes stay verbatim
        errs += [f"objection {i}: direction '{d}' (GR 24.08.2023 para 8.3 forbids it)" for d in DIRECTIVES if d in own]
        m = NOTES.search(shown) or NOTING.search(own)
        if m:
            errs.append(f"objection {i}: working note / reference '{m.group(0)}' in the text (goes into 'sources' or a warning)")
    if errs:
        raise SpecError("; ".join(errs))


def hishob_problem(o):
    rows = o.get("hishob")
    if not rows:
        return None
    vals = [num(r[1]) for r in rows]
    target = num(o.get("vasulpatra", 0)) or num(o.get("aakshepadhin", 0))
    if None in vals or target is None:
        return None
    total = round(sum(vals), 2)
    return None if abs(total - target) <= 0.005 else f"objection {o['kramank']}: hishob total {total} != {target}"


def build(spec, out):
    validate(spec)
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Twips(12240), Twips(15840)
    sec.left_margin = sec.right_margin = sec.top_margin = sec.bottom_margin = Twips(1440)
    sec.header_distance = sec.footer_distance = Twips(720)
    st = doc.styles["Normal"]
    st.font.size = Pt(SIZE)
    rpr = st.element.get_or_add_rPr()
    for c in rpr.findall(qn("w:rFonts")) + rpr.findall(qn("w:szCs")):
        rpr.remove(c)
    rpr.insert(0, el("w:rFonts", ascii=LATIN, hAnsi=LATIN, eastAsia=LATIN, cs=DEVA))
    rpr.find(qn("w:sz")).addnext(el("w:szCs", val=SIZE * 2))
    st.paragraph_format.space_after = Pt(10)
    st.paragraph_format.line_spacing = 1.15
    from docx.enum.style import WD_STYLE_TYPE
    doc.styles.add_style(STYLE_MARK, WD_STYLE_TYPE.PARAGRAPH).base_style = st

    varsh = year(spec.get("varsh"))
    for i, o in enumerate(spec["objections"]):
        g = lambda k, d=BLANK: str(o.get(k) or spec.get(k) or d)  # noqa: E731
        if i:
            doc.add_paragraph()
        table(doc, [
            [(o["kramank"], 1), (o["shirshak"], 5)],
            [("योजना संकेतांक", 1), ("योजनेचे नाव", 5)],
            [(g("yojana_sanketank"), 1), (g("yojana_nav"), 5)],
            cells("शाखा संकेतांक", "लेखा शिर्ष", "निधीचा स्त्रोत", "कलम", "एकूण अनियमितता", "गुंतलेली रक्कम"),
            cells(g("shakha"), g("lekha_shirsh"), g("nidhi_strot"), o["kalam"], len(o["abhipray"]), amount(o["guntleli"])),
        ], [1420, 1633, 1763, 1683, 2021, 870])
        doc.add_paragraph()
        table(doc, [cells("आक्षेपाधीन रक्कम", "वसूलपात्र रक्कम", "तात्पुरती अमान्य रक्कम", "अंतिम अमान्य रक्कम"),
                    cells(*[amount(o.get(k), 0) for k in ("aakshepadhin", "vasulpatra", "tatpurti", "antim")])],
              [2390, 2345, 2338, 2317])
        doc.add_paragraph()
        table(doc, [cells(o["shirshak"])], [WIDTH])
        doc.add_paragraph()
        t = table(doc, [cells(None)], [WIDTH])
        detail(t.rows[0].cells[0], o)
        doc.add_paragraph()
        h = o.get("hmm") or {}
        table(doc, [cells("अर्ध समास क्र.", "दिनांक \n(dd/mm/yyyy)", "लेप. वर्ष पासून \n(yyyy-yyyy+1)",
                          "लेप. वर्षा पर्यंत \n(yyyy-yyyy+1)", "ऑडीट कार्यालय संकेतांक"),
                    cells(h.get("kramank") or BLANK, h.get("dinank") or BLANK, year(o.get("varsh_pasun") or varsh),
                          year(o.get("varsh_paryant") or varsh), spec.get("audit_karyalay") or BLANK)],
              [1719, 2110, 1830, 1830, 1901])
        doc.add_paragraph()
        table(doc, [cells("लेखा परीक्षकाचा संकेतांक ", spec.get("lekhaparikshak") or BLANK)], [2899, 6491])
        doc.add_paragraph()
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    doc.save(out)
    import clean_meta
    clean_meta.clean_docx(out, fonts=False)
    return [p for p in map(hishob_problem, spec["objections"]) if p]


def is_format(path):
    """True for a .docx made by this builder: office_fonts / office_check keep its fonts."""
    import zipfile
    try:
        with zipfile.ZipFile(path) as z:
            return f'w:styleId="{STYLE_MARK}"'.encode() in z.read("word/styles.xml")
    except (OSError, KeyError, zipfile.BadZipFile):
        return False


def format_problems(path):
    """[] when the file still has the format's fonts, size, alignment, page and six tables per objection."""
    doc, P = Document(path), []
    body = doc.element.body
    tops = [t for t in body.iterchildren(qn("w:tbl"))]
    if not tops or len(tops) % 6:
        P.append(f"{len(tops)} tables (six per objection expected)")
    if [e for e in body.iterchildren(qn("w:p")) if "".join(e.itertext()).strip()]:
        P.append("text outside the format's tables")
    if list(body.iter(qn("w:jc"))) or list(body.iter(qn("w:sz"))) or list(body.iter(qn("w:b"))):
        P.append("alignment / size / bold set on the text (the format sets none)")
    bad = 0
    for r in body.iter(qn("w:r")):
        t = "".join(x.text or "" for x in r.iter(qn("w:t")))
        f = r.find(qn("w:rPr") + "/" + qn("w:rFonts"))
        face = f.get(qn("w:ascii")) if f is not None else None
        bad += face != (DEVA if DEVA_RUN.search(t) else None)
        if t != t.translate(DIGITS):
            P.append(f"Devanagari digits: {t[:30]}")
    if bad:
        P.append(f"{bad} text run(s) not {DEVA} (Marathi) / {LATIN} (digits, English)")
    st = doc.styles["Normal"]
    if st.font.name != LATIN or st.font.size != Pt(SIZE):
        P.append(f"base font not {LATIN} {SIZE}")
    s = doc.sections[0]
    if (s.page_width, s.page_height, s.left_margin, s.top_margin) != (Twips(12240), Twips(15840), Twips(1440), Twips(1440)):
        P.append("page size / margins")
    return P


def main(argv):
    if len(argv) != 2:
        print(__doc__)
        return 2
    try:
        problems = build(json.load(open(argv[0], encoding="utf-8")), argv[1])
    except (SpecError, json.JSONDecodeError) as e:
        print(f"SPEC ERROR: {e}", file=sys.stderr)
        return 2
    for p in problems:
        print(f"WARN: {p}", file=sys.stderr)
    print(f"OK {argv[1]}")
    return 3 if problems else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
