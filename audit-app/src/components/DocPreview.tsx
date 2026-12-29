// The case workspace's file pane (owner 29.12.2026: "वर्ड फाईल तयार झाल्यानंतर त्याचा प्रिव्ह्यू दिसायला पाहिजे … तेव्हाच AI
// सहाय्यकमध्ये कुठे बदल पाहिजे ते सांगता येईल"): the result file on the page, its objections as a list, a passage picked for
// the chat, the older versions and what changed between two of them. The stored file itself is never changed here.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { downloadFile, fileBytes, humanError } from '../lib/api';
import { diffLines, type DiffLine } from '../lib/diff';
import { fmtDate } from '../lib/format';
import { docLines, findObjections, inr, objectionAt, passageAt, type Objection } from '../lib/objections';
import type { CaseFile } from '../lib/types';
import type { ChatInsert } from './OfficeChat';
import { docxError, renderDocx } from './DocxView';
import PdfViewer from './PdfViewer';
import { useToast } from './Toast';
import { Modal, Skeleton, Spinner } from './ui';

const QUOTE_MAX = 200;
const PHONE = 640;
export const extOf = (f: CaseFile) => (/\.[a-z0-9]+$/i.exec(f.original_name)?.[0] || '').toLowerCase();
const IMG: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };
/** File types the page can show. */
export const canPreview = (f: CaseFile) => ['.docx', '.pdf', ...Object.keys(IMG)].includes(extOf(f));

export function DownloadButton({ f, compact }: { f: CaseFile; compact?: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" className="btn-ghost shrink-0" disabled={busy} aria-label={`डाउनलोड — ${f.original_name}`} title="डाउनलोड"
      onClick={async () => { setBusy(true); try { await downloadFile(f.id); } catch (e) { toast(humanError(e), 'err'); } finally { setBusy(false); } }}>
      {busy ? <Spinner className="h-4 w-4" /> : <span aria-hidden="true">⬇</span>} <span className={compact ? 'hidden sm:inline' : ''}>डाउनलोड</span>
    </button>
  );
}

interface Pick { no: string; text: string }

/** One DOCX, fitted to the pane; `onReady` gets the shown nodes. A click (or a text selection) reports the passage. */
function DocxPane({ fileId, onReady, onPick, whole }: { fileId: number; onReady?: (root: HTMLElement) => void; onPick?: (p: { el: Node; text: string } | null) => void; whole?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const ready = useRef(onReady);
  ready.current = onReady;
  const [state, setState] = useState<'load' | 'ok' | 'err'>('load');
  const [err, setErr] = useState('');
  const [narrow, setNarrow] = useState(() => window.innerWidth < PHONE);
  const keep = useRef(0); // scroll position kept when a new version of the same file replaces the shown one
  useEffect(() => {
    let alive = true;
    keep.current = host.current?.scrollTop || 0;
    setState('load');
    renderDocx(fileId).then(tmp => {
      if (!alive || !host.current) return;
      host.current.replaceChildren(...Array.from(tmp.childNodes));
      setState('ok');
    }, e => { if (alive) { setErr(docxError(e)); setState('err'); } });
    return () => { alive = false; };
  }, [fileId]);
  const read = narrow && !whole;
  useLayoutEffect(() => {
    const el = host.current;
    const wrap = el?.querySelector<HTMLElement>('.docx-wrapper');
    if (state !== 'ok' || !el || !wrap) return;
    const fit = () => {
      if (!el.clientWidth) return; // hidden tab
      setNarrow(window.innerWidth < PHONE);
      wrap.style.zoom = '';
      if (read) return;
      const z = Math.min(1, (el.clientWidth - 4) / ((wrap.querySelector<HTMLElement>('section.docx')?.offsetWidth || wrap.scrollWidth) + 16));
      if (z < 0.99) wrap.style.zoom = String(z);
    };
    fit();
    el.scrollTop = keep.current;
    ready.current?.(el);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [state, read, fileId]);
  const mark = (els: HTMLElement[]) => {
    host.current?.querySelectorAll('.docx-picked').forEach(e => e.classList.remove('docx-picked'));
    els.forEach(e => e.classList.add('docx-picked'));
  };
  function pick(e: MouseEvent<HTMLDivElement>) {
    if (!onPick || !(e.target instanceof Element) || e.target.closest('a')) return;
    const sel = window.getSelection();
    const picked = sel && !sel.isCollapsed && host.current?.contains(sel.anchorNode) && host.current.contains(sel.focusNode) ? sel.toString().replace(/\s+/g, ' ').trim() : '';
    if (picked.length > 1) {
      mark([]);
      return onPick({ el: sel!.getRangeAt(0).startContainer, text: picked });
    }
    const p = passageAt(e.target);
    mark(p?.els || []);
    onPick(p ? { el: e.target, text: p.text } : null);
  }
  return (
    <div className="flex h-full min-h-0 flex-col">
      {state === 'load' && <div className="space-y-2 p-3" aria-busy="true"><Skeleton className="h-6 w-1/3" /><Skeleton className="h-64 w-full" /></div>}
      {state === 'err' && <div className="m-3 rounded-lg bg-red-100 p-3 text-red-900 dark:bg-red-900/40 dark:text-red-100" role="alert">फाइल येथे दाखवता आली नाही: {err}</div>}
      <div ref={host} data-testid="docx" tabIndex={0} aria-label="फाइलचा मजकूर" onClick={pick}
        className={`docx-host min-h-0 flex-1 overflow-auto bg-slate-200 dark:bg-navy-950 ${onPick ? 'docx-pick' : ''} ${read ? 'docx-read' : ''}`} hidden={state !== 'ok'} />
    </div>
  );
}

function ImagePane({ f }: { f: CaseFile }) {
  const [src, setSrc] = useState('');
  const [err, setErr] = useState('');
  const [full, setFull] = useState(false);
  useEffect(() => {
    let alive = true;
    setSrc(''); setErr('');
    fileBytes(f.id).then(({ data }) => {
      const r = new FileReader();
      r.onload = () => alive && setSrc(String(r.result));
      r.onerror = () => alive && setErr('प्रतिमा उघडता आली नाही.');
      r.readAsDataURL(new Blob([data], { type: IMG[extOf(f)] }));
    }).catch(e => alive && setErr(humanError(e)));
    return () => { alive = false; };
  }, [f]);
  if (err) return <p className="m-3 rounded-lg bg-red-100 p-3 text-red-900 dark:bg-red-900/40 dark:text-red-100" role="alert">{err}</p>;
  if (!src) return <div className="p-3" aria-busy="true"><Skeleton className="h-64 w-full" /></div>;
  return (
    <div className="h-full overflow-auto bg-slate-200 dark:bg-navy-950">
      <button type="button" className={full ? 'block' : 'block w-full'} onClick={() => setFull(v => !v)} aria-label={full ? 'प्रतिमा पानाच्या रुंदीत दाखवा' : 'प्रतिमा मूळ आकारात दाखवा'}>
        <img src={src} alt={f.original_name} className={full ? 'max-w-none' : 'mx-auto max-w-full'} onError={() => setErr('प्रतिमा उघडता आली नाही.')} />
      </button>
    </div>
  );
}

/** Any stored file, filling the parent's height. */
export function FileView({ f }: { f: CaseFile }) {
  const ext = extOf(f);
  if (ext === '.docx') return <DocxPane key={f.id} fileId={f.id} />;
  if (ext === '.pdf') return <div className="h-full p-2"><PdfViewer key={f.id} fileId={f.id} fill /></div>;
  if (IMG[ext]) return <ImagePane key={f.id} f={f} />;
  return <p className="p-4 text-sm">या प्रकारची फाइल पानावर दाखवता येत नाही. कृपया ती डाउनलोड करून पाहावी.</p>;
}

/** Word-level view of a changed line pair. */
function Words({ a, b }: { a: string; b: string }) {
  const d = useMemo(() => diffLines(a.split(/(?<=\s)/), b.split(/(?<=\s)/)), [a, b]);
  return <>{d.map((x, i) => x.t === 'same' ? <span key={i}>{x.s}</span> : x.t === 'del'
    ? <del key={i} className="rounded bg-red-100 text-red-900 dark:bg-red-900/50 dark:text-red-100">{x.s}</del>
    : <ins key={i} className="rounded bg-green-100 text-green-900 no-underline dark:bg-green-900/50 dark:text-green-100">{x.s}</ins>)}</>;
}
type Change = { no: string; a: string; b: string };
/** Changed lines, an old line next to its new one where they stand together. */
function changesOf(d: DiffLine[], noOf: (t: DiffLine['t'], i: number) => string): Change[] {
  const out: Change[] = [];
  let ia = 0, ib = 0;
  for (let k = 0; k < d.length;) {
    if (d[k].t === 'same') { ia++; ib++; k++; continue; }
    const del: Change[] = [], add: Change[] = [];
    for (; k < d.length && d[k].t !== 'same'; k++) {
      if (d[k].t === 'del') del.push({ no: noOf('del', ia++), a: d[k].s, b: '' });
      else add.push({ no: noOf('add', ib++), a: '', b: d[k].s });
    }
    for (let i = 0; i < Math.max(del.length, add.length); i++) out.push({ no: add[i]?.no || del[i]?.no || '', a: del[i]?.a || '', b: add[i]?.b || '' });
  }
  return out;
}

function Compare({ from, to, onClose }: { from: CaseFile; to: CaseFile; onClose: () => void }) {
  const [rows, setRows] = useState<Change[] | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let alive = true;
    Promise.all([renderDocx(from.id), renderDocx(to.id)]).then(([x, y]) => {
      if (!alive) return;
      const a = docLines(x), b = docLines(y);
      setRows(changesOf(diffLines(a.map(l => l.s), b.map(l => l.s)), (t, i) => (t === 'del' ? a : b)[i]?.no || ''));
    }).catch(e => alive && setErr(docxError(e)));
    return () => { alive = false; };
  }, [from, to]);
  return (
    <Modal open onClose={onClose} title={`काय बदलले: आवृत्ती ${from.version} → ${to.version}`} wide>
      {err ? <p role="alert" className="text-red-800 dark:text-red-200">{err}</p> : !rows ? <Spinner /> : !rows.length ? <p>दोन्ही आवृत्त्यांच्या मजकुरात फरक नाही.</p> : (
        <>
          <p className="mb-2 text-sm"><del className="rounded bg-red-100 px-1 text-red-900 dark:bg-red-900/50 dark:text-red-100">काढलेला मजकूर</del> <ins className="rounded bg-green-100 px-1 text-green-900 no-underline dark:bg-green-900/50 dark:text-green-100">नवा मजकूर</ins></p>
          <ol className="divide-y divide-slate-200 dark:divide-navy-800">
            {rows.map((r, i) => (
              <li key={i} className="break-words py-2 text-sm [overflow-wrap:anywhere]">
                {r.no && r.no !== rows[i - 1]?.no && <div className="mb-1 font-bold">आक्षेप क्र. {r.no}</div>}
                <Words a={r.a} b={r.b} />
              </li>
            ))}
          </ol>
        </>
      )}
    </Modal>
  );
}

/** `outputs` = every stored result row of the case; `onInsert` = "येथे बदल हवा" (absent for a read-only viewer). */
export default function DocPreview({ outputs, onInsert, wide, onWide }: { outputs: CaseFile[]; onInsert?: (i: ChatInsert) => void; wide: boolean; onWide: () => void }) {
  const names = useMemo(() => {
    const seen = [...new Set([...outputs].sort((a, b) => b.id - a.id).map(f => f.original_name))];
    // the objections Word file first, then what can be shown, then the rest
    const rank = (n: string) => (/\.docx$/i.test(n) ? (n.includes('तपासणी') ? 1 : 0) : /\.pdf$/i.test(n) ? 2 : 3);
    return seen.sort((a, b) => rank(a) - rank(b));
  }, [outputs]);
  const [name, setName] = useState('');
  const [verId, setVerId] = useState<number | null>(null); // null = the newest
  const cur = names.includes(name) ? name : names[0];
  const versions = useMemo(() => outputs.filter(f => f.original_name === cur).sort((a, b) => b.version - a.version || b.id - a.id), [outputs, cur]);
  const f = versions.find(v => v.id === verId) || versions[0];
  const prev = versions[versions.indexOf(f) + 1];
  const old = f !== versions[0];
  const [objs, setObjs] = useState<Objection[]>([]);
  const [listOpen, setListOpen] = useState(() => window.innerWidth >= 1280);
  const [pick, setPick] = useState<Pick | null>(null);
  const [cmp, setCmp] = useState(false);
  const [whole, setWhole] = useState(false);
  const root = useRef<HTMLElement | null>(null);
  useEffect(() => { setPick(null); setObjs([]); }, [f?.id]);
  if (!f) return null;
  const word = extOf(f) === '.docx';
  const go = (o: Objection) => {
    const h = root.current;
    if (!h) return;
    h.scrollTop += o.el.getBoundingClientRect().top - h.getBoundingClientRect().top - 8;
    if (window.innerWidth < 1280) setListOpen(false);
  };
  const ask = (p: Pick) => {
    const q = p.text.length > QUOTE_MAX ? `${p.text.slice(0, QUOTE_MAX).trimEnd()}…` : p.text;
    onInsert?.({ file: f.original_name, at: Date.now(), text: `${p.no ? `आक्षेप क्र. ${p.no}` : 'फाइल'}${q ? `, मजकूर “${q}”` : ''}: ` });
    setPick(null);
    root.current?.querySelectorAll('.docx-picked').forEach(e => e.classList.remove('docx-picked'));
  };
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-2 dark:border-navy-800">
        {names.length > 1 ? (
          <select className="input min-w-0 flex-1" aria-label="तयार फाइल" value={cur} onChange={e => { setName(e.target.value); setVerId(null); }}>
            {names.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        ) : <h2 className="min-w-0 flex-1 basis-48 break-all text-sm font-bold">{f.original_name}</h2>}
        {versions.length > 1 && (
          <select className="input w-auto max-w-full" aria-label="आवृत्ती" value={f.id} onChange={e => setVerId(Number(e.target.value) === versions[0].id ? null : Number(e.target.value))}>
            {versions.map((v, i) => <option key={v.id} value={v.id}>आवृत्ती {v.version}{i ? '' : ' (नवी)'} — {fmtDate(v.created_at)}</option>)}
          </select>
        )}
        {word && prev && <button type="button" className="btn-ghost" onClick={() => setCmp(true)}>काय बदलले</button>}
        {word && <button type="button" className="btn-ghost sm:hidden" aria-pressed={whole} onClick={() => setWhole(v => !v)}>{whole ? 'मोठी अक्षरे' : 'पूर्ण पान'}</button>}
        <DownloadButton f={f} compact />
        <button type="button" className="btn-ghost hidden md:inline-flex" onClick={onWide}>{wide ? 'लहान करा' : 'मोठे करा'}</button>
      </div>
      {old && <p className="bg-amber-100 px-3 py-1.5 text-sm text-amber-950 dark:bg-amber-900/40 dark:text-amber-100" role="status">ही जुनी आवृत्ती आहे. <button type="button" className="font-semibold underline" onClick={() => setVerId(null)}>नवी आवृत्ती पाहा</button></p>}
      {objs.length > 0 && (
        <div className="border-b border-slate-200 dark:border-navy-800">
          <button type="button" className="flex min-h-tap w-full items-center justify-between px-3 text-left text-sm font-bold" aria-expanded={listOpen} onClick={() => setListOpen(v => !v)}>
            <span>आक्षेपांची सूची ({objs.length})</span><span aria-hidden="true">{listOpen ? '▴' : '▾'}</span>
          </button>
          {listOpen && (
            <ol className="max-h-44 divide-y divide-slate-100 overflow-y-auto border-t border-slate-100 dark:divide-navy-800 dark:border-navy-800">
              {objs.map((o, i) => (
                <li key={i} className="flex items-start gap-1 px-1">
                  <button type="button" className="min-h-tap min-w-0 flex-1 rounded px-2 py-1.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-navy-800" onClick={() => go(o)}>
                    <span className="block break-words"><b>{o.no}.</b> {o.title}</span>
                    <span className="block text-xs text-slate-600 dark:text-slate-300">कलम {o.kalam || '____'} · गुंतलेली रक्कम {o.involved ? `रु. ${inr(o.involved)}` : '____'}</span>
                  </button>
                  {onInsert && !old && <button type="button" className="btn-ghost my-1 shrink-0" aria-label={`आक्षेप क्र. ${o.no} मध्ये बदल हवा`} onClick={() => ask({ no: o.no, text: '' })}>बदल हवा</button>}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      <div className="min-h-0 flex-1">
        {word ? (
          <DocxPane key={cur} fileId={f.id} whole={whole}
            onReady={h => { root.current = h; setObjs(findObjections(h)); }}
            onPick={onInsert && !old ? p => setPick(p ? { no: root.current ? objectionAt(findObjections(root.current), p.el)?.no || '' : '', text: p.text } : null) : undefined} />
        ) : <FileView f={f} />}
      </div>
      {word && onInsert && !old && (
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 p-2 text-sm dark:border-navy-800" aria-live="polite">
          {pick ? (
            <>
              <span className="min-w-0 flex-1 basis-40"><b>{pick.no ? `आक्षेप क्र. ${pick.no}` : 'निवडलेला मजकूर'}:</b> <span className="line-clamp-2 break-words [overflow-wrap:anywhere]">{pick.text}</span></span>
              <button type="button" className="btn-primary" onClick={() => ask(pick)}>येथे बदल हवा</button>
            </>
          ) : <span className="text-slate-600 dark:text-slate-300">बदल सांगण्यासाठी फाइलमधील मजकुरावर क्लिक करावे.</span>}
        </div>
      )}
      {cmp && prev && <Compare from={prev} to={f} onClose={() => setCmp(false)} />}
    </div>
  );
}
