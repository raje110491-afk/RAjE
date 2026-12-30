#!/usr/bin/env python3
"""ref_intake.py — is a reference upload safe in the pushed library? (docs/REF_INTAKE.md)

  check <file or .zip> [...]
       Compares every file (every member of a .zip) with `library/` as it stands on origin/main (git blob id, i.e. the
       exact bytes). Prints one line per file that is NOT there, then per upload "SAFE <n> files" or "MISSING <m> of <n>".
       Exit 0 = every upload is safe, its page asset may be deleted; exit 1 = something is missing or unreadable:
       delete nothing.
Member names are data: nothing is extracted to disk."""
import hashlib
import os
import subprocess
import sys
import zipfile

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {"desktop.ini", "Thumbs.db", ".DS_Store"}


def blob_id(data):
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()


def pushed():
    subprocess.run(["git", "-C", REPO, "fetch", "-q", "origin", "main"], check=True)
    out = subprocess.run(["git", "-C", REPO, "ls-tree", "-r", "-z", "origin/main", "library/"],
                         check=True, capture_output=True).stdout
    return {row.split()[2].decode() for row in out.split(b"\0") if row}


def members(path):
    if not zipfile.is_zipfile(path) or path.lower().endswith((".docx", ".xlsx", ".pptx")):
        with open(path, "rb") as f:
            yield os.path.basename(path), f.read()
        return
    with zipfile.ZipFile(path) as z:
        for i in z.infolist():
            if not i.is_dir() and os.path.basename(i.filename) not in SKIP:
                yield i.filename, z.read(i)      # read() checks the CRC


def main(argv):
    if len(argv) < 2 or argv[0] != "check":
        sys.exit(__doc__)
    have, bad = pushed(), False
    for path in argv[1:]:
        n = miss = 0
        try:
            for name, data in members(path):
                n += 1
                if blob_id(data) not in have:
                    miss += 1
                    print(f"NOT IN LIBRARY {len(data)} {name}")
        except (OSError, RuntimeError, NotImplementedError, zipfile.BadZipFile) as e:
            print(f"UNREADABLE {path}: {e}")
            bad = True
            continue
        ok = n and not miss
        bad |= not ok
        print(f"{'SAFE' if ok else 'MISSING'} {n if ok else f'{miss} of {n}'} files: {os.path.basename(path)}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
