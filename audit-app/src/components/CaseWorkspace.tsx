// लेखापरीक्षण प्रकरणाचे कामाचे फलक: the result file on the left; AI सहाय्यक, तपासण्याचे मुद्दे and कागदपत्रे as tabs on the right.
// Below 1280 px the file is a tab of its own. Every pane stays mounted, so a half-written message is not lost.
import { useEffect, useState } from 'react';
import { api, humanError } from '../lib/api';
import { RUNS_RELOAD_EVENT } from '../lib/constants';
import { asArray, runWarningTexts } from '../lib/format';
import type { CaseFile, Run } from '../lib/types';
import { useCanWrite } from '../lib/auth';
import DocPreview, { canPreview, DownloadButton, FileView } from './DocPreview';
import { RepoBadge } from './FetchBanner';
import OfficeChat, { type ChatInsert } from './OfficeChat';
import { useToast } from './Toast';
import { Chip } from './ui';

/** The shown warnings with their index in runs.warnings (what runs.warnings_checked holds). */
export const warningItems = (r: Run | undefined) => asArray(r?.warnings).map((w, i) => ({ i, text: runWarningTexts([w])[0] })).filter(x => x.text);

function Checks({ run }: { run: Run }) {
  const toast = useToast();
  const canWrite = useCanWrite();
  const [done, setDone] = useState<number[]>(run.warnings_checked || []);
  const [busy, setBusy] = useState(false);
  useEffect(() => setDone(run.warnings_checked || []), [run.id, run.warnings_checked]);
  const items = warningItems(run);
  async function tick(i: number, on: boolean) {
    const before = done;
    setBusy(true);
    setDone(s => (on ? [...s, i] : s.filter(x => x !== i)));
    try {
      await api(`/api/run/${run.id}/checked`, { method: 'PATCH', body: { index: i, on } });
      window.dispatchEvent(new Event(RUNS_RELOAD_EVENT));
    } catch (e) { setDone(before); toast(humanError(e), 'err'); } finally { setBusy(false); }
  }
  const left = items.filter(x => !done.includes(x.i)).length;
  return (
    <div className="space-y-2 p-3">
      <p className="text-sm font-semibold" role="status">{left ? `${items.length} पैकी ${left} मुद्दे तपासायचे शिल्लक` : 'सर्व मुद्दे तपासले'}</p>
      <ul className="space-y-2">
        {items.map(x => {
          const on = done.includes(x.i);
          return (
            <li key={x.i}>
              <label className={`flex items-start gap-2 rounded-lg border p-2 text-sm ${on ? 'border-green-300 bg-green-50 text-slate-600 dark:border-green-900 dark:bg-green-900/20 dark:text-slate-300' : 'border-slate-300 dark:border-navy-700'}`}>
                <input type="checkbox" className="mt-1 h-4 w-4 shrink-0" checked={on} disabled={!canWrite || busy} onChange={e => void tick(x.i, e.target.checked)} />
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">{x.text}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Docs({ files }: { files: CaseFile[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const f = files.find(x => x.id === open);
  if (f) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex items-center gap-2 border-b border-slate-200 p-2 dark:border-navy-800">
          <button type="button" className="btn-ghost shrink-0" onClick={() => setOpen(null)}>← यादी</button>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold" title={f.original_name}>{f.original_name}</span>
          <DownloadButton f={f} compact />
        </div>
        <div className="min-h-0 flex-1"><FileView f={f} /></div>
      </div>
    );
  }
  if (!files.length) return <p className="p-3 text-sm text-slate-600 dark:text-slate-300">कागदपत्रे जोडलेली नाहीत.</p>;
  return (
    <ul className="divide-y divide-slate-200 px-3 dark:divide-navy-800">
      {files.map(x => (
        <li key={x.id} className="flex flex-wrap items-center gap-2 py-2">
          <span className="min-w-0 flex-1 basis-40 break-all text-sm">
            {x.original_name}{x.version > 1 && <span className="ml-1 text-slate-500">(आवृत्ती {x.version})</span>}
            {x.kind === 'template' && <span className="ml-2"><Chip tone="slate">साचा</Chip></span>} <RepoBadge f={x} />
          </span>
          {canPreview(x) && <button type="button" className="btn-ghost" aria-label={`पाहा — ${x.original_name}`} onClick={() => setOpen(x.id)}>पाहा</button>}
          <DownloadButton f={x} compact />
        </li>
      ))}
    </ul>
  );
}

type Tab = 'file' | 'chat' | 'checks' | 'docs';

export default function CaseWorkspace({ caseId, outputs, inputs, latest, onChanged }: { caseId: number; outputs: CaseFile[]; inputs: CaseFile[]; latest?: Run; onChanged: () => void }) {
  const canWrite = useCanWrite();
  const has = outputs.length > 0;
  const [tab, setTab] = useState<Tab>(has ? 'file' : 'chat');
  const [side, setSide] = useState<Tab>('chat'); // the right pane on wide screens, where the file is always shown
  const [insert, setInsert] = useState<ChatInsert | null>(null);
  const [wide, setWide] = useState(false);
  const checks = latest?.state === 'done' ? warningItems(latest) : [];
  const left = checks.filter(x => !(latest?.warnings_checked || []).includes(x.i)).length;
  useEffect(() => { if (has) setTab(t => (t === 'chat' ? 'file' : t)); }, [has]);
  useEffect(() => {
    if (!wide) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) setWide(false); };
    const o = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = o; window.removeEventListener('keydown', k); };
  }, [wide]);
  const pickTab = (t: Tab) => { setTab(t); if (t !== 'file') setSide(t); };
  const sideNow = side === 'checks' && !checks.length ? 'chat' : side;
  const tabNow = (tab === 'file' && !has) || (tab === 'checks' && !checks.length) ? 'chat' : tab;
  const tabs: { id: Tab; label: string }[] = [
    ...(has ? [{ id: 'file' as const, label: 'फाइल' }] : []),
    { id: 'chat', label: 'AI सहाय्यक' },
    ...(checks.length ? [{ id: 'checks' as const, label: left ? `तपासण्याचे मुद्दे (${left})` : 'तपासण्याचे मुद्दे ✓' }] : []),
    { id: 'docs', label: `कागदपत्रे (${inputs.length})` },
  ];
  // one class string per pane: shown by the tab below xl, by the right pane's own choice from xl
  const pane = (t: Tab) => `${tabNow === t ? 'block' : 'hidden'} ${sideNow === t ? 'xl:block' : 'xl:hidden'} h-full min-h-0 overflow-y-auto`;
  return (
    <section aria-label="तयार फाइल व AI सहाय्यक" className={`card flex flex-col overflow-hidden ${wide ? 'fixed inset-2 z-40' : 'h-[calc(100dvh-9rem)] min-h-[30rem]'}`}>
      <div className="flex min-h-0 flex-1 flex-col xl:flex-row">
        {has && (
          <div className={`${tabNow === 'file' ? 'order-2 flex-1' : 'hidden'} min-h-0 min-w-0 xl:order-1 xl:block xl:flex-1`}>
            <DocPreview outputs={outputs} wide={wide} onWide={() => setWide(v => !v)} onInsert={canWrite ? i => { setInsert(i); pickTab('chat'); } : undefined} />
          </div>
        )}
        <div className={`${tabNow === 'file' ? 'order-1 shrink-0' : 'min-h-0 flex-1'} flex min-w-0 flex-col xl:order-2 xl:min-h-0 ${has ? 'xl:w-[24rem] xl:flex-none xl:border-l xl:border-slate-200 xl:dark:border-navy-800' : 'xl:flex-1'}`}>
          <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-200 px-1 dark:border-navy-800" role="tablist">
            {tabs.map(t => (
              <button key={t.id} type="button" role="tab" aria-selected={tabNow === t.id} onClick={() => pickTab(t.id)}
                className={`min-h-tap shrink-0 whitespace-nowrap border-b-2 px-2.5 text-sm font-semibold ${t.id === 'file' ? 'xl:hidden' : ''} ${tabNow === t.id ? 'border-navy-700 text-navy-800 dark:border-navy-200 dark:text-white' : 'border-transparent text-slate-600 dark:text-slate-300'} ${sideNow === t.id ? 'xl:border-navy-700 xl:text-navy-800 xl:dark:border-navy-200 xl:dark:text-white' : 'xl:border-transparent xl:text-slate-600 xl:dark:text-slate-300'}`}>
                {t.label}
              </button>
            ))}
          </div>
          <div className={`${tabNow === 'file' ? 'hidden xl:block' : ''} min-h-0 flex-1`}>
            <div className={pane('chat')}><OfficeChat caseId={caseId} pane insert={insert} onChanged={onChanged} /></div>
            {latest && checks.length > 0 && <div className={pane('checks')}><Checks run={latest} /></div>}
            <div className={pane('docs')}><Docs files={inputs} /></div>
          </div>
        </div>
      </div>
    </section>
  );
}
