// In-browser fake of window.claude (db, assets, downloads, mcp, user) for the Playwright check (test/audit_e2e.py).
// Same behaviour as the node fake in src/lib/artifact/selftest.mjs; state is exposed as window.__mock for the test.
(() => {
  const store = new Map();
  const listeners = new Map();
  const leases = new Map();
  const blobs = new Map();
  const mcpCalls = [];
  let assetN = 0;
  const clone = v => JSON.parse(JSON.stringify(v));
  const snapOf = (path, body) => ({ id: path.split('/').pop(), exists: body !== undefined, data: () => (body === undefined ? undefined : clone(body)) });
  const collOf = path => path.split('/').slice(0, -1).join('/');
  const notify = coll => { for (const fn of listeners.get(coll) || []) fn(); };
  const listen = (coll, fn) => { if (!listeners.has(coll)) listeners.set(coll, new Set()); listeners.get(coll).add(fn); return () => listeners.get(coll).delete(fn); };
  function docRef(path) {
    return {
      id: path.split('/').pop(), path,
      get: async () => snapOf(path, store.get(path)),
      set: async d => { store.set(path, clone(d)); notify(collOf(path)); },
      update: async d => { if (!store.has(path)) throw { code: 'invalid_argument', message: 'missing' }; store.set(path, { ...store.get(path), ...clone(d) }); notify(collOf(path)); },
      delete: async () => { store.delete(path); notify(collOf(path)); },
      acquire: async ({ holder, ttlMs = 30000 }) => {
        const l = leases.get(path), now = Date.now();
        if (l && l.holder !== holder && l.until > now) return { acquired: false };
        leases.set(path, { holder, until: now + ttlMs }); return { acquired: true };
      },
      onSnapshot(next) { const emit = () => next(snapOf(path, store.get(path))); setTimeout(emit, 0); return listen(collOf(path), () => setTimeout(emit, 0)); },
    };
  }
  const cmpV = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0);
  const OPS = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a != null && cmpV(a, b) < 0, '<=': (a, b) => a != null && cmpV(a, b) <= 0,
    '>': (a, b) => a != null && cmpV(a, b) > 0, '>=': (a, b) => a != null && cmpV(a, b) >= 0, in: (a, b) => b.includes(a) };
  function queryRef(coll, q) {
    const docs = () => {
      let all = [...store.entries()].filter(([p]) => collOf(p) === coll).sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, b]) => snapOf(p, b));
      for (const [f, op, v] of q.wheres) all = all.filter(d => OPS[op](d.data()[f], v));
      if (q.order) {
        const [f, dir] = q.order;
        all.sort((x, y) => { const a = x.data()[f], b = y.data()[f]; if (a == null && b == null) return 0; if (a == null) return 1; if (b == null) return -1; return dir === 'desc' ? -cmpV(a, b) : cmpV(a, b); });
      }
      return q.lim ? all.slice(0, q.lim) : all;
    };
    return {
      where: (f, op, v) => queryRef(coll, { ...q, wheres: [...q.wheres, [f, op, v]] }),
      orderBy: (f, dir = 'asc') => queryRef(coll, { ...q, order: [f, dir] }),
      limit: n => queryRef(coll, { ...q, lim: n }),
      get: async () => ({ docs: docs(), docChanges: () => [] }),
      onSnapshot(next) {
        let prev = new Map();
        const emit = () => {
          const now = docs();
          const cur = new Map(now.map(d => [d.id, JSON.stringify(d.data())]));
          const changes = [];
          for (const d of now) if (!prev.has(d.id)) changes.push({ type: 'added', doc: d }); else if (prev.get(d.id) !== cur.get(d.id)) changes.push({ type: 'modified', doc: d });
          for (const [id, body] of prev) if (!cur.has(id)) changes.push({ type: 'removed', doc: snapOf(`${coll}/${id}`, JSON.parse(body)) });
          prev = cur;
          next({ docs: now, docChanges: () => changes, metadata: { fromCache: false } });
        };
        setTimeout(emit, 0);
        return listen(coll, () => setTimeout(emit, 0));
      },
    };
  }
  const collRef = coll => ({ ...queryRef(coll, { wheres: [], order: null, lim: null }), path: coll, doc: id => docRef(`${coll}/${id ?? Math.random().toString(36).slice(2)}`) });
  const caps = {
    db: { doc: docRef, collection: collRef },
    assets: {
      upload: async (blob, o) => { const id = (++assetN).toString(16).padStart(32, '0'); blobs.set(id, { blob, type: o?.type || blob.type, at: new Date().toISOString() }); return { id, url: `/_blob/${id}`, sizeBytes: blob.size, contentType: o?.type || blob.type }; },
      list: async () => ({ assets: [...blobs.entries()].map(([id, b]) => ({ id, url: `/_blob/${id}`, contentType: b.type, sizeBytes: b.blob.size, createdAt: b.at })),
        usage: { files: blobs.size, bytes: [...blobs.values()].reduce((a, b) => a + b.blob.size, 0), maxFiles: 1000, maxBytes: 1e9 } }),
      delete: async id => ({ deleted: blobs.delete(id) }),
    },
    downloads: { save: async () => ({ status: 'saved' }) },
    mcp: { callTool: async (server, tool, input) => { mcpCalls.push({ server, tool, input }); return { payload: { ok: true } }; } },
    user: {
      me: async () => ({ id: 'u-owner', name: 'Auditor', email: 'auditor@example.org', isOwner: true, canEdit: true }),
      isOwner: async () => true,
      can: async c => (c === 'data.write' ? true : null),
    },
  };
  // voice typing: the browser's recognition and the dictation capability
  window.__speech = { lang: '', fail: '', starts: 0, say: null }; // the first recognition ends after its phrase, later ones after silence
  window.SpeechRecognition = window.webkitSpeechRecognition = class {
    start() {
      const sp = window.__speech;
      sp.lang = this.lang;
      const say = t => this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: t }], { isFinal: true })] });
      sp.say = say; sp.end = () => this.onend();
      const n = ++sp.starts;
      if (sp.fail) setTimeout(() => { this.onerror({ error: sp.fail }); this.onend(); }, 50);
      else if (n === 1) { setTimeout(() => say('शिरजगाव'), 700); setTimeout(() => { say('शिरजगाव २०२४.'); this.onend(); }, 900); }
      else if (n === 2) setTimeout(() => { this.onerror({ error: 'no-speech' }); this.onend(); }, 300);
    }
    stop() { this.onend(); }
    abort() {}
  };
  const h = { onPartial: new Set(), onFinal: new Set(), onState: new Set() };
  const on = k => f => { h[k].add(f); return () => h[k].delete(f); };
  const emit = (k, e) => [...h[k]].forEach(f => f(e));
  caps.dictation = {
    onPartial: on('onPartial'), onFinal: on('onFinal'), onState: on('onState'), active: () => false,
    start: async o => { window.__dictLang = o?.language; emit('onState', { state: 'listening' }); setTimeout(() => emit('onFinal', { text: ' शिरजगाव.' }), 200); },
    stop: async () => emit('onState', { state: 'idle', reason: 'stopped' }),
  };
  store.set('meta/config', { trigger_id: 'trig_audit_test' });
  store.set('members/u-owner', { user_id: 'u-owner', role: 'owner', display_name: 'कनिष्ठ लेखापरीक्षक', designation: 'कनिष्ठ लेखापरीक्षक', office: 'स्थानिक निधी लेखापरीक्षा, अमरावती', mine: '' });
  const realFetch = window.fetch.bind(window);
  window.fetch = async (u, o) => {
    const m = /\/_blob\/([0-9a-f]{32})$/.exec(String(u));
    if (m) { const b = blobs.get(m[1]); return b ? new Response(b.blob, { status: 200 }) : new Response('', { status: 404 }); }
    return realFetch(u, o);
  };
  /** Worker stand-in: finish a queued run with a Word output (odd ids, contract "Numeric ids"). */
  async function finishRun(runId, caseId, b64 = 'UEsDBA==', warnings = []) {
    const ids = coll => [...store.keys()].filter(p => collOf(p) === coll).map(p => Number(p.split('/').pop()));
    const odd = coll => { const m = Math.max(0, ...ids(coll)); return m % 2 ? m + 2 : m + 1; };
    const now = new Date().toISOString();
    const up = await caps.assets.upload(new Blob([b64], { type: 'text/plain' }));
    const fid = odd('case_files');
    const name = 'लेखापरीक्षा_आक्षेप_शिरजगाव_2024-25.docx';
    const version = 1 + [...store.values()].filter(v => v?.case_id === caseId && v.original_name === name).length;
    store.set(`case_files/${fid}`, { id: fid, case_id: caseId, kind: 'office_output', storage_path: 'asset-parts:1', asset_id: null, asset_parts: [up.id],
      original_name: name, version, uploaded_by: null, created_at: now,
      content_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size_bytes: 6 });
    notify('case_files');
    const r = store.get(`runs/${runId}`);
    store.set(`runs/${runId}`, { ...r, state: 'done', step: 'तयार', last_step: 'तपासणी चालू', finished_at: now, step_at: now,
      summary: 'तपासणी नोंद: 2 कागदपत्रे तपासली. आक्षेप 3 — (1) मोजमाप पुस्तिकेत तपासणी अधिकाऱ्याची स्वाक्षरी नाही; (2) निविदा सूचना प्रसिद्धीचा पुरावा नाही; (3) पूर्णत्व प्रमाणपत्राचा दिनांक ____.',
      warnings, letter_needed: null, essential_points: [], grs_attached: [], grs_missing: [] });
    notify('runs');
    const c = store.get(`cases/${caseId}`);
    store.set(`cases/${caseId}`, { ...c, stage: 'मसुदा तयार', updated_at: now });
    notify('cases');
  }
  window.__mock = { store, blobs, mcpCalls, finishRun, dump: () => Object.fromEntries([...store.entries()].map(([k, v]) => [k, clone(v)])) };
  window.claude = { use: async n => caps[n] ?? null };
})();
