# SETUP.md — लेखापरीक्षण कक्ष पान व काम (scheduled task) पहिल्यांदा तयार करणे

## आधी लागणारे (एकदाच)
1. claude.ai चे **Pro (किंवा त्यावरील: Max / Team / Enterprise)** खाते. Free खात्यावर Claude Code व scheduled tasks
   उपलब्ध नाहीत, त्यामुळे हे पान चालणार नाही.
2. हा repository आपल्या स्वतःच्या GitHub खात्यात (आपली प्रत). नाव काहीही चालेल.
3. claude.ai -> Settings -> Connectors (किंवा claude.ai/code) मध्ये GitHub जोडणे आणि या repository ला परवानगी देणे.
4. claude.ai/code वर **या repository वर नवीन Claude Code session** उघडणे (cloud environment, default चालेल; internet
   access "Trusted" / default ठेवावा — npm व GR साइटसाठी लागतो).

## Session मध्ये पेस्ट करायचा एकच संदेश
खालील संपूर्ण मजकूर (``` च्या आतील) जसाच्या तसा एकाच वेळी पेस्ट करावा. Session सर्व काम स्वतः करील; परवानगी विचारली
तर "Allow" द्यावे.

```
लेखापरीक्षण कक्ष पहिल्यांदा सेट करायचा आहे. खालील सर्व पायऱ्या क्रमाने, न थांबता पूर्ण कराव्यात आणि शेवटी मराठीत अहवाल द्यावा.

Set up the लेखापरीक्षण कक्ष for this account. Read CLAUDE.md and docs/SETUP.md first, then do every step below in
order without stopping to ask (ask only if a tool call is refused):

(a) Build: `cd audit-app && npm ci && npm run build:artifact` (must end with "artifact postbuild").

(b) Create the page with the Artifact tool (load the artifact skills the tool asks for first). Publish
    audit-app/dist-artifact/index.html as a NEW artifact, title "लेखापरीक्षण कक्ष", icon "audit", with these files
    (published path -> source): icon.svg, icon-192.png, icon-512.png, icon-maskable.svg, icon-maskable-192.png,
    icon-maskable-512.png, manifest.webmanifest (each from audit-app/dist-artifact/<same name>), and EXACTLY these
    capabilities:
    {"assets":{},"db":{"rules":[{"path":"","read":"view","write":"admin"},{"path":"meta","write":"owner"},{"path":"meta/worker","write":"admin"}]},"downloads":true,"user":{"scopes":["profile"]},"mcp":{"servers":[{"server":"Claude Code Remote","tools":["fire_trigger"]}]},"speech":{},"dictation":{}}
    Note the new page URL (https://claude.ai/artifact/...).

(c) Write config/page.json = {"page_url": "<the new page URL>"} (nothing else), then
    `git add config/page.json && git commit -m "setup: page url" && git push` to the repository's default branch
    (main). If this session works on another branch, merge it into main and push main. If pushing main is refused,
    push the branch, open a pull request into main, and tell me in Marathi that I must merge it.

(d) Create the scheduled task with the create_trigger tool: name "लेखापरीक्षण कक्ष — काम", NO cron_expression and NO
    run_once_at (it only runs when the page fires it), initiation "human_request", in this session's environment
    (this repository must be in it). Its prompt (standalone, English), with <REPO URL> = `git remote get-url origin`
    without any token and <PAGE URL> = the page URL of step (b):
    "You are the worker of the लेखापरीक्षण कक्ष page. Clone this repository (<REPO URL>) or, if it is already cloned,
    `git pull -q` in it. Read CLAUDE.md, docs/WORKER.md and tools/work_rules/audit.md (and the files they name), then
    follow docs/WORKER.md exactly for the page in config/page.json (if that file is missing or empty, the page is
    <PAGE URL>). Never ask questions; open points become run warnings. At the end send one short Marathi line: runs
    done / failed and the number of objections."
    Note the trigger id (trig_...).

(e) Write the page db doc meta/config with the ArtifactData tool on the new page:
    set meta/config = {"trigger_id": "<trig id of step d>", "triggers": {}}
    Then read it back and check trigger_id.

(f) Report to me in Marathi: the page link, the scheduled task name and its approval setting (if its runs will ask
    for approval, tell me to switch it to automatic approval in the task's settings), whether config/page.json reached
    main, and any step that failed with its reason.
```

## संदेशानंतर
- पान उघडा -> "नवीन प्रकरण" -> संस्था, वर्ष, विषय निवडा -> कागदपत्रे जोडा -> सुरू करा. पान scheduled task सुरू करते;
  निकाल (आक्षेप Word फाइल) काही मिनिटांनी त्याच प्रकरणात दिसतो.
- Scheduled task च्या settings मध्ये "Automatically approve" चालू ठेवणे चांगले; नाहीतर काम परवानगीसाठी थांबू शकते.
- पान केवळ ज्यांच्याशी share केले त्यांनाच दिसते (Share मेनू). दुसऱ्या व्यक्तीच्या खात्यातून काम सुरू करायचे असेल तर
  त्या व्यक्तीचा स्वतःचा scheduled task लागतो (`meta/config.triggers[<त्यांचा viewer id>]`, audit-app/src/lib/artifact/README.md).

## Files published with the page
Source folder: `audit-app/dist-artifact/` (made by `npm run build:artifact`; not committed).

| Published path | Source |
|---|---|
| (page) | audit-app/dist-artifact/index.html |
| icon.svg | audit-app/dist-artifact/icon.svg |
| icon-192.png | audit-app/dist-artifact/icon-192.png |
| icon-512.png | audit-app/dist-artifact/icon-512.png |
| icon-maskable.svg | audit-app/dist-artifact/icon-maskable.svg |
| icon-maskable-192.png | audit-app/dist-artifact/icon-maskable-192.png |
| icon-maskable-512.png | audit-app/dist-artifact/icon-maskable-512.png |
| manifest.webmanifest | audit-app/dist-artifact/manifest.webmanifest |

`sw.js` is built too but not published (the artifact page does not use a service worker).

Capabilities (first publish only; a republish omits the field so the page keeps them):
```
{"assets":{},"db":{"rules":[{"path":"","read":"view","write":"admin"},{"path":"meta","write":"owner"},{"path":"meta/worker","write":"admin"}]},"downloads":true,"user":{"scopes":["profile"]},"mcp":{"servers":[{"server":"Claude Code Remote","tools":["fire_trigger"]}]},"speech":{},"dictation":{}}
```
`speech` and `dictation` = the microphones of the page (src/lib/voice.ts; added 30.12.2026). The Claude mobile app gives a page neither:
there (and on a phone whose browser refuses or stays silent) the button opens the keyboard on the field and the keyboard's own
microphone types into it (01.01.2027).

## Republish after a code change (same URL, data kept)
Paste in a Claude Code session on this repository:
```
Republish the लेखापरीक्षण कक्ष page after the code change: `cd audit-app && npm ci && npm run typecheck &&
node src/lib/artifact/selftest.mjs && npm run build:artifact`. Then with the Artifact tool: read the page of
config/page.json first (action read), then publish audit-app/dist-artifact/index.html with url = that page_url, the same
files as docs/SETUP.md "Files published with the page", and NO capabilities field (the page keeps its own). Do not
create a new artifact. Report in Marathi.
```
- The page's db (cases, files, runs) and `meta/config` are not touched by a republish.
- Optional checks before republishing: `python3 audit-app/test/audit_e2e.py /tmp/shots [desktop|phone|voice]` (Playwright, mock page; no part = all).
- A new scheduled task (e.g. after deleting the old one): create it as step (d), then write its id into `meta/config`
  as step (e).
