# REF_INTAKE.md — reference material: into the library, then off the page

Owner's standing instruction (30.12.2026): reference material (संदर्भ साहित्य) given on the page or in a chat is stored in
GitHub, and the page space it used is freed, by Claude, in the same piece of work. Never ask the owner to do either.

When: the owner gives reference material in a chat; and at the end of a worker session (WORKER.md §4.4) for every
`ref_files` row whose `asset_id` or `asset_parts` is set.

1. **Claim** (worker only): update the row with `intake_at` = now (pinned). `intake_at` less than 2 h old, or a conflict
   -> another session has it: skip.
2. **Download** as WORKER.md §1; `tools/asset_join.py` must print OK.
3. **Sort.** This repository is PUBLIC. Published law, GRs, circulars, manuals, printed audit reports -> library.
   Personal papers, records of an audited body, drafts and anything unclear -> never into the repository: the
   asset stays on the page and the file is named to the owner.
4. **Store** each new file under `library/sthanik_nidhi_lekhapariksha/<01–04>/…`, one line in that folder's INDEX.tsv,
   and a VISHAY_SUCHI.tsv line for a provision actually read. Skip a file already there byte for byte. No file over
   95 MiB. Commit, push to `main`.
5. **Verify**: `python3 tools/ref_intake.py check <downloaded upload> …` compares with origin/main. Go on only for an upload
   that prints SAFE. A MISSING upload keeps its asset.
6. **Free**: update the row first (pinned): `asset_id`, `asset_parts`, `storage_path` = null, `library_path` = the
   folder, `note` = Marathi line with the number of files stored; then delete exactly that row's assets.
   The row itself stays, so the owner still sees what was given.
7. **Report** once, in Marathi: files stored, space freed, files kept back and why.

Only `ref_files` assets are freed this way. Case files (`case_files`) are never deleted by this procedure.
