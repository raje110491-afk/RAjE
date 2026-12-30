// Archive UI (artifact build; lib/artifact/README.md "Archive"): files brought back from the repo, the page's
// file-store meter + "जागा रिकामी करा", and the "रेपोत" badge of a file that is only in the repo.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { api, humanError } from '../lib/api';
import { getFetching, getStorageTick, subscribeFetching, subscribeStorage, type Removed, type StoredFile } from '../lib/artifact/api';
import { Chip, Modal, Spinner } from './ui';
import { useToast } from './Toast';

const MB = 1024 * 1024;
const mb = (b: number) => Math.round(b / MB);
export interface Usage { bytes: number; maxBytes: number; files: number; maxFiles: number; pct: number }

/** "⏳ रेपोतून आणत आहे… <name>" while a file is being brought back (opening / downloading it waits for it). */
export function FetchBanner() {
  const list = useSyncExternalStore(subscribeFetching, getFetching);
  if (!list.length) return null;
  return (
    <div className="no-print mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-amber-900 dark:border-amber-900 dark:bg-amber-900/30 dark:text-amber-100" role="status">
      <Spinner className="h-4 w-4" />
      <span className="font-bold">⏳ रेपोतून आणत आहे…</span>
      <span className="min-w-0 break-all text-sm">{list.map(x => x.name).join(', ')}</span>
      <span className="w-full text-xs text-amber-800 dark:text-amber-200">साधारण काही मिनिटे; फाइल आल्यावर आपोआप उघडेल.</span>
    </div>
  );
}

/** Small "🗄 रेपोत" chip of a file that is only in the repo (opening it fetches it automatically). */
export function RepoBadge({ f }: { f: { storage_path?: string | null } }) {
  if (!/^repo:/.test(String(f.storage_path || ''))) return null;
  return <Chip tone="slate" title="ही फाइल रेपोमध्ये जतन आहे; उघडल्यावर आपोआप पानावर आणली जाईल">🗄 रेपोत</Chip>;
}

/** Page file-store usage (null: not shown — read-only viewer, or the runtime cannot list). Re-read after an upload or
 *  an eviction (storage tick). */
export function useStorage(enabled: boolean): Usage | null {
  const tick = useSyncExternalStore(subscribeStorage, getStorageTick);
  const [u, setU] = useState<Usage | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    api<Usage | null>('/api/storage').then(x => { if (live) setU(x); }, () => undefined);
    return () => { live = false; };
  }, [enabled, tick]);
  return enabled ? u : null;
}

const tone = (pct: number) => (pct > 90 ? 'red' : pct >= 70 ? 'amber' : 'green');
const BAR: Record<string, string> = { green: 'bg-green-600', amber: 'bg-amber-500', red: 'bg-red-600' };

/** "फाइल-साठा 812 / 1024 MB (79%)" + a bar: green < 70 %, amber 70-90 %, red > 90 %. */
export function StorageMeter({ u, className = '' }: { u: Usage; className?: string }) {
  const t = tone(u.pct);
  return (
    <div className={className} title={`${u.files} / ${u.maxFiles} फाइल`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
        <span className="font-semibold">फाइल-साठा</span>
        <span className="tabular-nums"><b>{mb(u.bytes)}</b> / {mb(u.maxBytes)} MB <span className={t === 'green' ? 'text-green-700 dark:text-green-400' : t === 'amber' ? 'text-amber-700 dark:text-amber-400' : 'text-red-700 dark:text-red-400'}>({Math.round(u.pct)}%)</span></span>
      </div>
      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(u.pct)} aria-label="फाइल-साठा वापर">
        <div className={`h-full ${BAR[t]}`} style={{ width: `${Math.min(100, Math.max(1, u.pct))}%` }} />
      </div>
    </div>
  );
}

const OPEN_SPACE = 'open-space-dialog';
/** "🗑 जागा रिकामी करा": opens the dialog mounted once in the layout (SpaceDialog). */
export function SpaceButton({ className = 'btn-ghost' }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_SPACE))}>
      <span aria-hidden="true">🗑</span> जागा रिकामी करा
    </button>
  );
}
const keyOf = (f: StoredFile) => `${f.ref ? 'r' : 'c'}${f.id}`; // the two tables have their own ids
const size = (b: number) => (b >= MB / 10 ? `${(b / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** Files stored on the page, biggest first: pick, confirm, remove (POST /api/storage/remove). */
export function SpaceDialog() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<StoredFile[] | null>(null);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setList(null); setErr(''); setSel(new Set()); setSure(false);
    try { setList(await api<StoredFile[]>('/api/storage/files')); } catch (e) { setErr(humanError(e)); }
  }, []);
  useEffect(() => {
    const f = () => { setOpen(true); void load(); };
    window.addEventListener(OPEN_SPACE, f);
    return () => window.removeEventListener(OPEN_SPACE, f);
  }, [load]);
  const free = (list || []).filter(f => !f.busy);
  const picked = free.filter(f => sel.has(keyOf(f)));
  const saved = free.filter(f => f.archived);
  const lost = picked.filter(f => !f.archived).length;
  const pick = (ids: string[]) => { setSel(new Set(ids)); setSure(false); };
  async function remove() {
    setBusy(true);
    try {
      const r = await api<Removed>('/api/storage/remove', { method: 'POST', body: { ids: picked.filter(f => !f.ref).map(f => f.id), refs: picked.filter(f => f.ref).map(f => f.id) } });
      toast(`${r.removed} फाइल्स काढल्या; ${size(r.freed_bytes)} जागा रिकामी झाली.${r.skipped_busy ? ` ${r.skipped_busy} फाइल्सच्या प्रकरणांचे काम चालू असल्याने त्या ठेवल्या.` : ''}${r.incomplete ? ` ${r.incomplete} फाइल्सची जागा पूर्ण रिकामी झाली नाही.` : ''}`, r.incomplete ? 'err' : 'ok');
    } catch (e) {
      toast(humanError(e), 'err');
    } finally {
      setBusy(false);
      void load();
    }
  }
  return (
    <Modal open={open} onClose={() => { if (!busy) setOpen(false); }} title="🗑 जागा रिकामी करा" wide>
      {err ? <p className="text-red-800 dark:text-red-200">{err}</p> : !list ? <div className="flex justify-center p-6"><Spinner /></div> : !list.length ? (
        <p>पानावर एकही फाइल साठवलेली नाही.</p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm">काढायच्या फाइल्स निवडाव्यात. <b>"कायमची जाईल"</b> असे लिहिलेली फाइल परत मिळणार नाही; "रेपोत प्रत आहे" ती उघडल्यावर परत येते. "ग्रंथालयात जतन आहे" त्या संदर्भ साहित्याची पानावरील मूळ प्रत जाईल; ग्रंथालयातील प्रत लेखापरीक्षणासाठी कायम राहील.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" disabled={busy || !saved.length} onClick={() => pick(saved.map(keyOf))}>जतन असलेल्या निवडा</button>
            <button type="button" className="btn-ghost" disabled={busy || !free.length} onClick={() => pick(free.map(keyOf))}>सर्व निवडा</button>
            <button type="button" className="btn-ghost" disabled={busy || !sel.size} onClick={() => pick([])}>निवड रद्द करा</button>
          </div>
          <ul className="max-h-[42vh] divide-y divide-slate-200 overflow-auto rounded-lg border border-slate-200 dark:divide-navy-800 dark:border-navy-800">
            {list.map(f => (
              <li key={keyOf(f)}>
                <label className={`flex min-h-tap items-start gap-3 px-3 py-2 text-sm ${f.busy ? 'opacity-60' : 'cursor-pointer'}`}>
                  <input type="checkbox" className="mt-1" disabled={busy || f.busy} checked={!f.busy && sel.has(keyOf(f))}
                    onChange={() => pick(sel.has(keyOf(f)) ? [...sel].filter(x => x !== keyOf(f)) : [...sel, keyOf(f)])} />
                  <span className="min-w-0 flex-1">
                    <span className="block break-all font-semibold">{f.name}{f.version > 1 ? ` (आवृत्ती ${f.version})` : ''}</span>
                    <span className="block break-words text-slate-500 dark:text-slate-400">{f.ref ? `संदर्भ साहित्य${f.note ? ` • ${f.note}` : ''}` : `${f.output ? 'तयार फाइल' : 'जोडलेले कागदपत्र'} • ${f.case_title}`}</span>
                    <span className="block">{f.busy ? 'काम चालू आहे — आत्ता काढता येणार नाही' : f.archived ? (f.ref ? 'ग्रंथालयात जतन आहे' : 'रेपोत प्रत आहे') : 'कायमची जाईल'}</span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">{size(f.bytes)}</span>
                </label>
              </li>
            ))}
          </ul>
          {!sure ? (
            <button type="button" className="btn-primary" disabled={busy || !picked.length} onClick={() => setSure(true)}>
              निवडलेल्या फाइल्स काढा{picked.length ? ` (${picked.length} • ${size(picked.reduce((s, f) => s + f.bytes, 0))})` : ''}
            </button>
          ) : (
            <div className="space-y-2 rounded-lg border border-red-300 bg-red-50 p-3 text-red-900 dark:border-red-900 dark:bg-red-900/30 dark:text-red-100" role="alert">
              <p className="font-semibold">{picked.length} फाइल्स पानावरून काढायच्या आहेत का?{lost ? ` त्यापैकी ${lost} कायमच्या जातील; त्या परत मिळणार नाहीत.` : ''}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-primary" disabled={busy} onClick={() => void remove()}>{busy && <Spinner className="h-4 w-4" />} हो, काढा</button>
                <button type="button" className="btn-ghost" disabled={busy} onClick={() => setSure(false)}>नको</button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/** ≥ 85 %: the warning banner with the button (every width; the phone has no sidebar meter). */
export function StorageBanner({ u }: { u: Usage | null }) {
  if (!u || u.pct < 85) return null;
  return (
    <div className={`no-print mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-2.5 ${u.pct > 90 ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-900/30 dark:text-red-100' : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-900/30 dark:text-amber-100'}`} role="status">
      <span className="font-bold tabular-nums">⚠ फाइल-साठा {Math.round(u.pct)}% भरला ({mb(u.bytes)} / {mb(u.maxBytes)} MB)</span>
      <span className="text-sm">नको असलेल्या फाइल्स पानावरून काढता येतील; रेपोत किंवा ग्रंथालयात जतन असलेली प्रत कायम राहील.</span>
      <SpaceButton className="btn-primary min-h-tap" />
    </div>
  );
}
