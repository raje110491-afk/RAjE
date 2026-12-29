"""marathi_digits.py — optional Devanagari digits in a saved .docx (build_audit_objections.py --marathi-digits).
English statements (Latin text, quoted English) keep ASCII digits; everything else gets ० – ९.

Usage: python3 tools/marathi_digits.py FILE.docx   (rewrites in place, prints the number of digits converted)."""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

_DEV_DIGITS = str.maketrans("0123456789", "०१२३४५६७८९")
_QUOTE_RE = re.compile(r"“[^”]*”|\([^()]*\)")
_LEAD_NUM_RE = re.compile(r"[0-9][0-9/.\-]* ?$")


def english_spans(text):
    """Character indices of `text` that belong to an English statement (keep English digits)."""
    import font_rule
    keep = set()
    if not font_rule.deva(text):   # digits-only text (a table cell "4200") is Marathi; Latin text is English
        return set(range(len(text))) if font_rule.LATIN_RE.search(text) else set()
    for m in _QUOTE_RE.finditer(text):
        if not font_rule.deva(m.group(0)) and font_rule.LATIN_RE.search(m.group(0)):
            keep.update(range(m.start(), m.end()))
    i = 0
    for piece, eng in font_rule.segments(text):
        if eng:
            keep.update(range(i, i + len(piece)))
            lead = _LEAD_NUM_RE.search(text[:i])
            if lead:
                keep.update(range(lead.start(), i))
        i += len(piece)
    return keep


def marathi_digits_docx(path):
    """Rewrite the saved .docx in place; returns the number of digits converted."""
    if os.environ.get("LJ_ASCII_DIGITS") == "1":   # env switch: keep ASCII digits
        return 0
    import zipfile, tempfile, shutil
    from lxml import etree
    W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    parts = re.compile(r"word/(document|header\d*|footer\d*)\.xml")
    total = 0
    fd, tmp = tempfile.mkstemp(suffix=".docx", dir=os.path.dirname(os.path.abspath(path))); os.close(fd)
    try:
        with zipfile.ZipFile(path) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
            for it in zin.infolist():
                data = zin.read(it.filename)
                if parts.fullmatch(it.filename):
                    root = etree.fromstring(data); n = 0
                    for p in root.iter(W + "p"):
                        ts = [t for t in p.iter(W + "t")]
                        text = "".join(t.text or "" for t in ts)
                        if not re.search(r"[0-9]", text):
                            continue
                        keep = english_spans(text); pos = 0
                        for t in ts:
                            s = t.text or ""
                            new = "".join(c.translate(_DEV_DIGITS) if (c.isascii() and c.isdigit() and pos + k not in keep)
                                          else c for k, c in enumerate(s))
                            n += sum(1 for a, b in zip(s, new) if a != b)
                            t.text = new; pos += len(s)
                    if n:
                        total += n
                        data = etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)
                zout.writestr(it, data)
        shutil.move(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    return total


if __name__ == "__main__":
    for f in sys.argv[1:]:
        print(f, marathi_digits_docx(f))
