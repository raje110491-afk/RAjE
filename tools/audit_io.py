"""audit_io.py — file-name and input helpers of the audit worker (docs/WORKER.md §3.1).

    import sys; sys.path.insert(0, "tools"); import audit_io as E
    E.newest(files, ("extra_doc", "template", "office_output"))   # newest version of each (kind, original_name)
    E.unique_dst("/tmp/r<run id>", kind, original_name, taken)      # -> /tmp/r<run id>/in/<kind>/<disk-safe name>

Also safe_name, fs_name (a name that fits the disk: Linux NAME_MAX = 255 bytes, Devanagari is 3 bytes a character),
strip_upload_prefix (the page's "xxxxxxxx-" upload prefix), run_summary (summary text of status.json). Pure stdlib."""
import hashlib
import os
import re

FS_NAME_MAX = 200
UPLOAD_PREFIX = re.compile(r"^(?=[0-9a-f]{0,7}[a-f])[0-9a-f]{8}-", re.I)
# A full UUID file name is a machine-made name of its own: kept exactly as uploaded.
UUID_NAME = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\.[A-Za-z0-9]{1,8})?$", re.I)
GRS_MISSING_HEAD = "GR मिळाले नाहीत"


def safe_name(n):
    n = os.path.basename(str(n).replace("\\", "/")).strip()
    return n if n not in ("", ".", "..") else "file"


def fs_name(name, limit=FS_NAME_MAX):
    """Basename of `name` that fits the disk: unchanged when its UTF-8 length <= limit; else the stem is cut on a
    character boundary and "~" + 6 hex of sha1(full basename) goes before the extension (deterministic)."""
    b = safe_name(str(name))
    if len(b.encode("utf-8")) <= limit:
        return b
    stem, ext = os.path.splitext(b)
    if len(ext.encode("utf-8")) > 16:
        stem, ext = b, ""
    tag = "~" + hashlib.sha1(b.encode("utf-8")).hexdigest()[:6]
    room = limit - len((tag + ext).encode("utf-8"))
    cut = stem.encode("utf-8")[:room].decode("utf-8", "ignore").rstrip()
    return cut + tag + ext


def strip_upload_prefix(n):
    if UUID_NAME.match(os.path.basename(str(n))):
        return n
    return UPLOAD_PREFIX.sub("", n)


def newest(files, kinds):
    """The newest version (then highest id) of each (kind, original_name) among `files` whose kind is in `kinds`."""
    best = {}
    for f in files:
        if f["kind"] in kinds:
            k = (f["kind"], f["original_name"])
            if k not in best or (f["version"], f["id"]) > (best[k]["version"], best[k]["id"]):
                best[k] = f
    return sorted(best.values(), key=lambda f: (f["kind"], f["original_name"]))


def unique_dst(work, kind, name, taken):
    """Local path <work>/in/<kind>/<fs_name(name)>, made unique with " (2)", " (3)" … against the set `taken`."""
    dst = os.path.join(work, "in", kind, fs_name(name))
    stem, ext = os.path.splitext(dst)
    k = 2
    while dst in taken:
        dst = f"{stem} ({k}){ext}"; k += 1
    taken.add(dst)
    return dst


def run_summary(st):
    """status.json -> the run summary; a non-empty `grs_missing` list is named first ("GR मिळाले नाहीत: …")."""
    summ = str(st.get("summary") or "").strip()
    miss = st.get("grs_missing") if isinstance(st.get("grs_missing"), list) else []
    items = [(" ".join(str(x) for x in g.values() if x not in (None, "")) if isinstance(g, dict) else str(g)).strip()
             for g in miss]
    items = [x for x in items if x]
    if not items or summ.startswith(GRS_MISSING_HEAD):
        return summ
    return f"{GRS_MISSING_HEAD}: " + "; ".join(items) + (f" — {summ}" if summ else "")
