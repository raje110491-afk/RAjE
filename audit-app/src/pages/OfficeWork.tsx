// कार्यालयीन काम (owner 20.11.2026): everyday office work that is not a proposal — "these 2-3 documents, put the information
// into this format", calculations on figures, neat tables, a PPT. Decisions: a separate tab (office tasks never appear with
// the proposals); outputs Excel (formulas) / Word / PPT / PDF; English text Times New Roman, Marathi DVOT-SurekhMR.
// An office task = a `cases` doc with work_type 'office' (subject = title); inputs = case_files extra_doc / template; a run
// = runs kind 'full' with instructions + outputs ⊆ OFFICE_OUTPUT_KEYS; results = case_files kind office_output
// (docs/WORKER.md §3b). A later run on the same task = a correction that starts from the newest results; it is asked
// in the task's AI सुधारणा-चॅट (components/OfficeChat.tsx, 21.11.2026).
// लेखापरीक्षण कक्ष (audit-app): this page is the app's main flow — an office task = a लेखापरीक्षण प्रकरण (one local body,
// one financial year); its fields: cases.desk / office / category / subject + cases.audit (audit-app/AUDIT_CONTRACT.md).
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, downloadFile, humanError } from '../lib/api';
import { newestByName, uploadAndRun, uploadProblem } from '../lib/office';
import { getStorageTick, subscribeStorage } from '../lib/artifact/api';
import { UPLOAD_TOTAL_MB } from '../lib/limits';
import { sb } from '../lib/supabase';
import { useData, useLatestRuns } from '../lib/data';
import { useCanWrite } from '../lib/auth';
import {
  AUDIT_BODY_TYPES, AUDIT_DEFAULT_OUTPUTS, AUDIT_OUTPUT_KEYS, AUDIT_STAGES, AUDIT_TOPICS, upvibhagFor, hasUpvibhag, AUDIT_VIBHAG, auditBodyOf, auditFileLabel,
  auditStage, OFFICE_ACCEPT, RUNS_RELOAD_EVENT, OFFICE_OUTPUT_LABEL, OFFICE_STEPS, OFFICE_WORK_TYPE, RUN_STATE_LABEL,
  runActive, runNeedsFire, runTone, stageTone, type AuditBodyType, type AuditInfo, type OfficeOutputKey,
} from '../lib/constants';
import { fmtBytes, fmtDateTime, runWarningTexts } from '../lib/format';
import type { Case, CaseFile, Run } from '../lib/types';
import { useToast } from '../components/Toast';
import { useRuns, RunNotStarted } from '../components/RunProgress';
import { Chip, Empty, Field, Progress, Section, Spinner } from '../components/ui';
import OfficeChat from '../components/OfficeChat';
import { RepoBadge } from '../components/FetchBanner';

const ARTIFACT = import.meta.env.VITE_BACKEND === 'artifact';
const INSTR_MAX = 3000; // + the audit details line (the run instruction limit is 4000)
const MAX_FILES = 25;
const UPLOAD_LABEL = 'कागदपत्रे जोडा (प्रशासकीय मान्यता, तांत्रिक मान्यता, अंदाजपत्रक, मोजमाप पुस्तिका, पूर्णत्व प्रमाणपत्र, देयके, निविदा कागदपत्रे, नोंदवह्या)';
const DEFAULT_INSTR = 'जोडलेल्या कागदपत्रांचे वरील लेखापरीक्षा विषयांनुसार, संबंधित लेखासंहिता, अधिनियम व शासन निर्णयांच्या आधारे लेखापरीक्षण करून त्रुटींवर लेखापरीक्षा आक्षेप तयार करावेत.';

/** Financial years offered: the current one and the 9 before it ("2026-27", "2025-26" …). */
function fyOptions(): string[] {
  const d = new Date();
  const start = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return Array.from({ length: 10 }, (_, i) => { const y = start - i; return `${y}-${String((y + 1) % 100).padStart(2, '0')}`; });
}
const auditOf = (c: Case): AuditInfo | null => (c.audit && typeof c.audit === 'object' ? c.audit : null);
/** "<name> <type>, ता. <taluka>, जि. <district> — वित्तीय वर्ष <fy>" (cases.subject of an audit case). */
export function auditTitle(a: Pick<AuditInfo, 'body_type' | 'body_name' | 'taluka' | 'district' | 'fy'>): string {
  const type = auditBodyOf(a.body_type)?.label || '';
  const place = [a.taluka ? `ता. ${a.taluka}` : '', a.district ? `जि. ${a.district}` : ''].filter(Boolean).join(', ');
  const body = [[a.body_name, type].filter(Boolean).join(' '), place].filter(Boolean).join(', ') || 'लेखापरीक्षण प्रकरण';
  return a.fy ? `${body} — वित्तीय वर्ष ${a.fy}` : body;
}
/** The audit details as the first lines of the run instruction (the worker reads `instructions`; AUDIT_CONTRACT.md). */
export function auditInstruction(a: AuditInfo, text: string): string {
  const type = auditBodyOf(a.body_type)?.label || '____';
  const missing = !a.body_type || !a.body_name || !a.taluka || !a.district || !a.fy;
  return [
    `लेखापरीक्षण प्रकरण: ${a.vibhag || '____'} — ${type}: ${a.body_name || '____'}; तालुका: ${a.taluka || '____'}; जिल्हा: ${a.district || '____'}; वित्तीय वर्ष: ${a.fy || '____'}`,
    `लेखापरीक्षा विषय: ${a.topics.length ? a.topics.join(', ') : 'सर्व'}`,
    ...(hasUpvibhag(a.body_type) ? [`उपविभाग: ${a.upvibhag?.length ? a.upvibhag.join(', ') : 'सर्व'}`] : []),
    ...(missing ? ['वरील ____ असलेली माहिती जोडलेल्या कागदपत्रांत स्पष्ट असल्यास तेथून घ्यावी; नसल्यास ____ ठेवावी.'] : []),
    text,
  ].join('\n');
}

/** Office runs write their own step texts (OFFICE_STEPS); index of the progress row. */
function officeStep(r: Run): number {
  const last = OFFICE_STEPS.length - 1;
  if (r.state === 'done') return last;
  const t = (r.state === 'failed' ? r.last_step : r.step) || '';
  const i = OFFICE_STEPS.findIndex(s => t.includes(s.key));
  if (i >= 0) return i;
  return r.state === 'running' ? 1 : 0;
}

function OutputPicker({ value, onChange }: { value: OfficeOutputKey[]; onChange: (v: OfficeOutputKey[]) => void }) {
  return (
    <fieldset>
      <legend className="label">कोणती फाइल तयार करावी?</legend>
      <div className="flex flex-wrap gap-2">
        {AUDIT_OUTPUT_KEYS.map(k => {
          const on = value.includes(k);
          return (
            <label key={k} className={`flex min-h-tap cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${on ? 'border-navy-600 bg-navy-50 font-semibold dark:bg-navy-800' : 'border-slate-300 dark:border-navy-700'}`}>
              <input type="checkbox" checked={on} onChange={() => onChange(on ? value.filter(x => x !== k) : AUDIT_OUTPUT_KEYS.filter(x => x === k || value.includes(x)))} />
              {OFFICE_OUTPUT_LABEL[k]}
            </label>
          );
        })}
      </div>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">काहीही निवडले नाही तर तपासणी नोंद फक्त येथे मजकुरात मिळेल.</p>
    </fieldset>
  );
}

function FilePick({ label, hint, files, onChange, multiple = true }: { label: string; hint: string; files: File[]; onChange: (f: File[]) => void; multiple?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <span className="label">{label}</span>
      <button type="button" className="btn-ghost" onClick={() => ref.current?.click()}>
        <span aria-hidden="true">📎</span> {multiple ? 'फाइल्स निवडा' : 'फाइल निवडा'}
      </button>
      <input
        ref={ref}
        type="file"
        multiple={multiple}
        accept={OFFICE_ACCEPT}
        className="sr-only"
        aria-label={label}
        onChange={e => {
          const add = Array.from(e.target.files || []);
          onChange(multiple ? [...files, ...add].slice(0, MAX_FILES) : add.slice(0, 1));
          if (ref.current) ref.current.value = '';
        }}
      />
      <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">{hint}</span>
      {files.length > 1 && <span className="mt-1 block text-sm font-semibold">{files.length} फाइल्स — एकूण {fmtBytes(files.reduce((t, f) => t + f.size, 0))}</span>}
      {files.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 rounded bg-slate-50 px-2 py-1 dark:bg-navy-800">
              <span className="min-w-0 break-all">{f.name} <span className="text-slate-500">({fmtBytes(f.size)})</span></span>
              <button type="button" className="text-red-700 dark:text-red-300" aria-label={`${f.name} काढा`} onClick={() => onChange(files.filter((_, j) => j !== i))}>✕</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TopicPicker({ value, onChange, items = AUDIT_TOPICS, legend = 'लेखापरीक्षा विषय', note = 'काहीही निवडले नाही तर सर्व विषयांची तपासणी होईल.' }: { value: string[]; onChange: (v: string[]) => void; items?: readonly string[]; legend?: string; note?: string }) {
  return (
    <fieldset>
      <legend className="label">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map(t => {
          const on = value.includes(t);
          return (
            <label key={t} className={`flex min-h-tap cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${on ? 'border-navy-600 bg-navy-50 font-semibold dark:bg-navy-800' : 'border-slate-300 dark:border-navy-700'}`}>
              <input type="checkbox" checked={on} onChange={() => onChange(on ? value.filter(x => x !== t) : items.filter(x => x === t || value.includes(x)))} />
              {t}
            </label>
          );
        })}
      </div>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{note}</p>
    </fieldset>
  );
}

function NewTask() {
  const { refresh } = useData();
  const toast = useToast();
  const nav = useNavigate();
  const fys = useMemo(fyOptions, []);
  const [bodyType, setBodyType] = useState<AuditBodyType | ''>('');
  const [bodyName, setBodyName] = useState('');
  const [taluka, setTaluka] = useState('');
  const [district, setDistrict] = useState('');
  const [fy, setFy] = useState(fys[1]);
  const [topics, setTopics] = useState<string[]>([]);
  const [upvibhag, setUpvibhag] = useState<string[]>([]);
  useEffect(() => setUpvibhag([]), [bodyType]);
  const [instr, setInstr] = useState('');
  const [docs, setDocs] = useState<File[]>([]);
  const [tpl, setTpl] = useState<File[]>([]);
  const [outs, setOuts] = useState<OfficeOutputKey[]>(AUDIT_DEFAULT_OUTPUTS);
  const [busy, setBusy] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    const body = auditBodyOf(bodyType);
    const audit: AuditInfo = { body_type: body?.id ?? '', vibhag: body?.vibhag ?? '', body_name: bodyName.trim(), taluka: taluka.trim(), district: district.trim(), fy, topics, upvibhag: hasUpvibhag(body?.id) ? upvibhag : [] };
    setBusy('फाइल्स तपासत आहे…');
    const problem = await uploadProblem([...docs, ...tpl]);
    if (problem) { toast(problem, 'err'); setBusy(''); return; }
    setBusy('प्रकरणाची नोंद करत आहे…');
    let caseId: number | null = null;
    try {
      const c = await api<Case>('/api/cases', {
        method: 'POST',
        body: { subject: auditTitle(audit), work_type: OFFICE_WORK_TYPE, desk: body?.id, category: body?.vibhag, office: audit.body_name || undefined, audit },
      });
      caseId = c.id;
      await uploadAndRun(c.id, docs, tpl, auditInstruction(audit, instr.trim() || DEFAULT_INSTR), outs, setBusy);
      toast('लेखापरीक्षण सुरू झाले. आक्षेपांची फाइल याच प्रकरणात मिळेल.');
      await refresh();
      nav(`/office/${c.id}`);
    } catch (err) {
      toast(humanError(err), 'err');
      if (caseId) {
        await refresh();
        nav(`/office/${caseId}`);
      }
    } finally {
      setBusy('');
    }
  }
  return (
    <Section title="➕ नवीन लेखापरीक्षण प्रकरण">
      <form className="space-y-4" onSubmit={e => void submit(e)}>
        <p className="text-sm text-slate-600 dark:text-slate-300">कोणतीही माहिती सक्तीची नाही. रिकामी माहिती कागदपत्रांत स्पष्ट असल्यास तेथून घेतली जाईल.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="संस्था प्रकार">
            <select className="input" aria-label="संस्था प्रकार" value={bodyType} onChange={e => setBodyType(e.target.value as AuditBodyType | '')}>
              <option value="">— निवडावे —</option>
              {AUDIT_VIBHAG.map(v => (
                <optgroup key={v} label={v}>
                  {AUDIT_BODY_TYPES.filter(b => b.vibhag === v).map(b => <option key={b.id} value={b.id}>{b.label}</option>)}
                </optgroup>
              ))}
            </select>
          </Field>
          <Field label="संस्थेचे नाव">
            <input className="input" maxLength={200} value={bodyName} onChange={e => setBodyName(e.target.value)} placeholder="उदा. मौजे शिरजगाव" />
          </Field>
          <Field label="तालुका">
            <input className="input" maxLength={200} value={taluka} onChange={e => setTaluka(e.target.value)} placeholder="उदा. चांदूर बाजार" />
          </Field>
          <Field label="जिल्हा">
            <input className="input" maxLength={200} value={district} onChange={e => setDistrict(e.target.value)} placeholder="उदा. अमरावती" />
          </Field>
          <Field label="वित्तीय वर्ष">
            <select className="input" aria-label="वित्तीय वर्ष" value={fy} onChange={e => setFy(e.target.value)}>
              <option value="">— नमूद नाही —</option>
              {fys.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </Field>
        </div>
        {hasUpvibhag(bodyType) && (
          <TopicPicker value={upvibhag} onChange={setUpvibhag} items={upvibhagFor(bodyType)} legend="उपविभाग (जिल्हा परिषद / पंचायत समिती)" note="काहीही निवडले नाही तर सर्व उपविभागांची तपासणी होईल." />
        )}
        <TopicPicker value={topics} onChange={setTopics} />
        <FilePick label={UPLOAD_LABEL} hint={`PDF, JPG, PNG, TIF, Word (DOCX), Excel (XLSX) — एका वेळी जास्तीत जास्त ${MAX_FILES} फाइल्स, एकूण ${UPLOAD_TOTAL_MB} MB पर्यंत.`} files={docs} onChange={setDocs} />
        <FilePick label="आक्षेपाचा नमुना / साचा (असल्यास)" hint="याच नमुन्यात आक्षेप तयार केले जातील." files={tpl} onChange={setTpl} multiple={false} />
        <Field label="विशेष सूचना (असल्यास)" hint={`${instr.length}/${INSTR_MAX} अक्षरे`}>
          <textarea
            className="input min-h-[6rem]"
            maxLength={INSTR_MAX}
            value={instr}
            onChange={e => setInstr(e.target.value)}
            placeholder={`रिकामे ठेवल्यास: ${DEFAULT_INSTR}`}
          />
        </Field>
        <OutputPicker value={outs} onChange={setOuts} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary" disabled={!!busy}>
            {busy ? <Spinner className="h-4 w-4" /> : <span aria-hidden="true">▶</span>} लेखापरीक्षण सुरू करा
          </button>
          {busy && <span className="text-sm text-slate-600 dark:text-slate-300" role="status">{busy}</span>}
        </div>
      </form>
    </Section>
  );
}

function stateChip(r: Run | undefined) {
  if (!r) return <Chip tone="slate">सुरू नाही</Chip>;
  if (ARTIFACT && runNeedsFire(r)) return <Chip tone="amber">सुरू झाले नाही</Chip>;
  return <Chip tone={runTone(r.state)}>{RUN_STATE_LABEL[r.state] || r.state}</Chip>;
}

/** Lower case, Devanagari digits as 0-9 ("२०२४-२५" finds 2024-25). */
const norm = (t: string) => t.normalize('NFC').toLowerCase().replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966));
const typeOf = (c: Case) => auditBodyOf(auditOf(c)?.body_type || c.desk)?.id ?? '';

/** The cases by type of local body (the five types with their counts, grouped in the list), plus a word search. */
function TaskList() {
  const { officeCases, loading } = useData();
  const latest = useLatestRuns();
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const all = useMemo(() => [...officeCases].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)), [officeCases]);
  const found = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return all;
    return all.filter(c => {
      const a = auditOf(c);
      const text = norm([c.subject, c.office, a?.body_name, a?.taluka, a?.district, a?.fy, auditBodyOf(a?.body_type || c.desk)?.label, auditStage(c.stage)].filter(Boolean).join(' '));
      return words.every(w => text.includes(w));
    });
  }, [all, q]);
  const groups = useMemo(() => [...AUDIT_BODY_TYPES.map(b => ({ id: b.id as string, label: b.label as string })), { id: '', label: 'संस्था प्रकार नमूद नाही' }]
    .map(g => ({ ...g, rows: found.filter(c => typeOf(c) === g.id) })), [found]);
  const shown = groups.filter(g => g.rows.length && (!type || g.id === type));
  const total = shown.reduce((n, g) => n + g.rows.length, 0);
  return (
    <Section title={`लेखापरीक्षण प्रकरणे (${total})`}>
      <div className="mb-3 space-y-3">
        <input id="case-search" type="search" className="input" aria-label="प्रकरण शोधा" placeholder="शोधा: संस्थेचे नाव, तालुका, जिल्हा किंवा वर्ष" value={q} onChange={e => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-2" role="group" aria-label="स्थानिक संस्था प्रकार">
          {[{ id: '', label: 'सर्व', n: found.length }, ...groups.filter(g => g.id).map(g => ({ id: g.id, label: g.label, n: g.rows.length }))].map(v => (
            <button key={v.id || 'all'} type="button" aria-pressed={type === v.id} onClick={() => setType(v.id)}
              className={`min-h-tap rounded-full border px-3 py-1 text-sm font-semibold ${type === v.id ? 'border-navy-700 bg-navy-700 text-white dark:bg-navy-600' : 'border-slate-300 dark:border-navy-700'}`}>
              {v.label} ({v.n})
            </button>
          ))}
        </div>
      </div>
      {loading && !all.length ? (
        <Spinner />
      ) : !all.length ? (
        <Empty icon="🗂️" title="अजून कोणतेही लेखापरीक्षण प्रकरण नाही" hint="'नवीन लेखापरीक्षण प्रकरण' मधून संस्थेचा तपशील व कागदपत्रे देऊन लेखापरीक्षण सुरू करावे." />
      ) : !total ? (
        <Empty icon="🔍" title="या निवडीत प्रकरण सापडले नाही">
          <button type="button" className="btn-ghost" onClick={() => { setQ(''); setType(''); }}>सर्व प्रकरणे दाखवा</button>
        </Empty>
      ) : (
        <div className="space-y-5">
          {shown.map(g => (
            <section key={g.id || 'other'} aria-label={g.label}>
              <h3 className="rounded-lg bg-slate-100 px-3 py-2 text-base font-bold dark:bg-navy-800">{g.label} ({g.rows.length})</h3>
              <ul className="divide-y divide-slate-200 dark:divide-navy-800">
                {g.rows.map(c => (
                  <li key={c.id}>
                    <Link to={`/office/${c.id}`} className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 hover:bg-slate-50 dark:hover:bg-navy-800">
                      <span className="min-w-[14rem] flex-1">
                        <span className="block break-words font-semibold">{c.subject || `प्रकरण क्र. ${c.id}`}</span>
                        <span className="block text-sm text-slate-500 dark:text-slate-400">{fmtDateTime(c.created_at)}</span>
                      </span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <Chip tone={stageTone(auditStage(c.stage))}>{auditStage(c.stage)}</Chip>
                        {stateChip(latest.get(c.id))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Section>
  );
}

function FileRow({ f, label }: { f: CaseFile; label?: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <span className="min-w-0 flex-1 break-all text-sm">
        {f.original_name}
        {f.version > 1 && <span className="ml-1 text-slate-500">(आवृत्ती {f.version})</span>}
        {label && <span className="ml-2"><Chip tone="slate">{label}</Chip></span>}
        <span className="ml-2"><RepoBadge f={f} /></span>
      </span>
      <button
        type="button"
        className="btn-ghost"
        disabled={busy}
        aria-label={`डाउनलोड — ${f.original_name}`}
        onClick={async () => {
          setBusy(true);
          try {
            await downloadFile(f.id);
          } catch (e) {
            toast(humanError(e), 'err');
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? <Spinner /> : <span aria-hidden="true">⬇</span>} डाउनलोड
      </button>
    </li>
  );
}

function RunBox({ run }: { run: Run }) {
  const i = officeStep(run);
  const failed = run.state === 'failed';
  const active = runActive(run) && !(ARTIFACT && runNeedsFire(run));
  const pct = (i / (OFFICE_STEPS.length - 1)) * 100;
  const warns = runWarningTexts(run.warnings);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {stateChip(run)}
        <span className="text-sm text-slate-500 dark:text-slate-400">{fmtDateTime(run.created_at)}</span>
      </div>
      {ARTIFACT && runNeedsFire(run) ? (
        <RunNotStarted run={run} />
      ) : (
        <>
          <Progress pct={failed ? 100 : pct} tone={failed ? 'red' : run.state === 'done' ? 'green' : 'blue'} active={active} label="लेखापरीक्षणाची प्रगती" />
          <ol className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {OFFICE_STEPS.map((s, k) => (
              <li key={s.key} className={k < i || run.state === 'done' ? 'text-green-700 dark:text-green-300' : k === i ? (failed ? 'font-bold text-red-700 dark:text-red-300' : 'font-bold text-blue-700 dark:text-blue-300') : 'text-slate-400'}>
                {k < i || run.state === 'done' ? '✓' : k === i ? '●' : '○'} {s.label}
              </li>
            ))}
          </ol>
        </>
      )}
      {failed && run.step && <p className="break-words text-sm text-red-800 dark:text-red-200">{run.step}</p>}
      {run.summary && (
        <div className="whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-sm dark:bg-navy-800">{run.summary}</div>
      )}
      {warns.length > 0 && (
        <details className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-100">
          <summary className="cursor-pointer font-semibold">⚠ तपासण्याचे मुद्दे ({warns.length})</summary>
          <ul className="mt-1 list-disc space-y-1 pl-5">{warns.map((w, k) => <li key={k} className="break-words">{w}</li>)}</ul>
        </details>
      )}
    </div>
  );
}

/** Case page: add documents to an existing case and start the audit (again), e.g. after a run that had no documents. */
function AddDocs({ c, hasInputs, working, onChanged }: { c: Case; hasInputs: boolean; working: boolean; onChanged: () => void }) {
  const toast = useToast();
  const [docs, setDocs] = useState<File[]>([]);
  const [busy, setBusy] = useState('');
  const a = auditOf(c);
  async function start() {
    setBusy('फाइल्स तपासत आहे…');
    const problem = await uploadProblem(docs);
    if (problem) { toast(problem, 'err'); setBusy(''); return; }
    try {
      await uploadAndRun(c.id, docs, [], a ? auditInstruction(a, DEFAULT_INSTR) : DEFAULT_INSTR, AUDIT_DEFAULT_OUTPUTS, setBusy);
      toast('लेखापरीक्षण सुरू झाले. आक्षेपांची फाइल याच प्रकरणात मिळेल.');
      setDocs([]);
    } catch (err) {
      toast(humanError(err), 'err');
    } finally {
      setBusy('');
      window.dispatchEvent(new Event(RUNS_RELOAD_EVENT));
      onChanged();
    }
  }
  return (
    <Section title="📎 कागदपत्रे अपलोड करा">
      <div className="space-y-3">
        <FilePick label={UPLOAD_LABEL} hint={`PDF, JPG, PNG, TIF, Word (DOCX), Excel (XLSX) — एका वेळी जास्तीत जास्त ${MAX_FILES} फाइल्स, एकूण ${UPLOAD_TOTAL_MB} MB पर्यंत.`} files={docs} onChange={setDocs} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" disabled={!!busy || working || (!docs.length && !hasInputs)} onClick={() => void start()}>
            {busy ? <Spinner className="h-4 w-4" /> : <span aria-hidden="true">▶</span>} {docs.length ? 'अपलोड करून लेखापरीक्षण सुरू करा' : 'लेखापरीक्षण पुन्हा सुरू करा'}
          </button>
          {busy ? <span className="text-sm text-slate-600 dark:text-slate-300" role="status">{busy}</span>
            : working ? <span className="text-sm text-slate-500 dark:text-slate-400">काम चालू आहे — ते पूर्ण झाल्यावर सुरू करता येईल.</span>
            : !docs.length && !hasInputs ? <span className="text-sm text-slate-500 dark:text-slate-400">आधी फाइल्स निवडाव्यात.</span> : null}
        </div>
      </div>
    </Section>
  );
}

function TaskDetail({ id }: { id: number }) {
  const { officeCases, loading, refresh } = useData();
  const c = officeCases.find(x => x.id === id);
  const runs = useRuns(id);
  const canWrite = useCanWrite();
  const storageTick = useSyncExternalStore(subscribeStorage, getStorageTick); // files uploaded / removed
  const [files, setFiles] = useState<CaseFile[] | null>(null);
  const loadFiles = useCallback(async () => {
    const { data } = await sb().from('case_files').select('*').eq('case_id', id).order('created_at', { ascending: false });
    setFiles(((data as CaseFile[]) || []).filter(f => f.kind !== 'spec'));
  }, [id]);
  const latest = runs?.[0];
  // re-read the files when a run of this task finishes (new results)
  const doneKey = (runs || []).filter(r => r.state === 'done' || r.state === 'failed').map(r => r.id).join(',');
  useEffect(() => {
    void loadFiles();
  }, [loadFiles, doneKey, storageTick]);
  if (!c) {
    return loading ? <Spinner /> : <Empty icon="🔍" title="हे लेखापरीक्षण प्रकरण सापडले नाही"><Link to="/" className="btn-ghost">प्रकरणांची यादी</Link></Empty>;
  }
  const outputs = files ? newestByName(files, ['office_output']) : [];
  const a = auditOf(c);
  const inputs = files ? newestByName(files, ['extra_doc', 'template']) : [];
  return (
    <div className="space-y-4">
      <div>
        <Link to="/" className="text-sm text-navy-700 underline dark:text-navy-200">← लेखापरीक्षण प्रकरणे</Link>
        <h1 className="mt-1 break-words text-xl font-bold">{c.subject || `प्रकरण क्र. ${c.id}`}</h1>
      </div>
      <Section title="प्रकरणाचा तपशील">
        <AuditFacts c={c} a={a} />
        <StageBox c={c} />
      </Section>
      <Section title="स्थिती व तपासणी नोंद">
        {!runs ? <Spinner /> : latest ? <RunBox run={latest} /> : <p className="text-sm">अजून लेखापरीक्षण सुरू झालेले नाही.</p>}
      </Section>
      {canWrite && files && runs && (
        <AddDocs key={id} c={c} hasInputs={inputs.length > 0} working={!!latest && runActive(latest) && !(ARTIFACT && runNeedsFire(latest))}
          onChanged={() => { void refresh(); void loadFiles(); }} />
      )}
      <Section title={`लेखापरीक्षा आक्षेप — तयार फाइल्स (${outputs.length})`}>
        {!files ? <Spinner /> : outputs.length ? (
          <ul className="divide-y divide-slate-200 dark:divide-navy-800">{outputs.map(f => <FileRow key={f.id} f={f} label={auditFileLabel(f.original_name) || undefined} />)}</ul>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">अजून आक्षेपांची फाइल तयार झालेली नाही.</p>
        )}
      </Section>
      <OfficeChat caseId={id} onChanged={() => { void refresh(); void loadFiles(); }} />
      <Section title={`जोडलेली कागदपत्रे (${inputs.length})`}>
        {!files ? <Spinner /> : inputs.length ? (
          <ul className="divide-y divide-slate-200 dark:divide-navy-800">{inputs.map(f => <FileRow key={f.id} f={f} label={f.kind === 'template' ? 'साचा' : undefined} />)}</ul>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">फाइल दिलेली नाही.</p>
        )}
      </Section>
    </div>
  );
}

/** Audit facts of the case (cases.audit; older rows: desk / office / category). */
function AuditFacts({ c, a }: { c: Case; a: AuditInfo | null }) {
  const rows: [string, string][] = [
    ['विभाग', a?.vibhag || c.category || '____'],
    ['संस्था प्रकार', auditBodyOf(a?.body_type || c.desk)?.label || '____'],
    ['संस्थेचे नाव', a?.body_name || c.office || '____'],
    ['तालुका', a?.taluka || '____'],
    ['जिल्हा', a?.district || '____'],
    ['वित्तीय वर्ष', a?.fy || '____'],
    ['लेखापरीक्षा विषय', a?.topics?.length ? a.topics.join(', ') : 'सर्व'],
    ...(hasUpvibhag(a?.body_type || c.desk) ? [['उपविभाग', a?.upvibhag?.length ? a.upvibhag.join(', ') : 'सर्व'] as [string, string]] : []),
  ];
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-slate-500 dark:text-slate-400">{k}</dt>
          <dd className="break-words font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Stage track + change (cases.stage, AUDIT_STAGES; the contract's 'अभ्यास चालू' / 'मसुदा तयार' are shown as their audit stage). */
function StageBox({ c }: { c: Case }) {
  const { setStage } = useData();
  const canWrite = useCanWrite();
  const toast = useToast();
  const cur = auditStage(c.stage);
  const i = (AUDIT_STAGES as readonly string[]).indexOf(cur);
  return (
    <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 dark:border-navy-800">
      <ol className="flex flex-wrap gap-x-3 gap-y-1 text-xs" aria-label="टप्पे">
        {AUDIT_STAGES.map((s, k) => (
          <li key={s} className={k < i ? 'text-green-700 dark:text-green-300' : k === i ? 'font-bold text-blue-700 dark:text-blue-300' : 'text-slate-400'}>
            {k < i ? '✓' : k === i ? '●' : '○'} {s}
          </li>
        ))}
      </ol>
      {canWrite && (
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">टप्पा बदलावा:</span>
          <select className="input w-auto" aria-label="टप्पा बदलावा" value={i >= 0 ? cur : ''} onChange={async e => {
            try { await setStage(c.id, e.target.value); toast('टप्पा बदलला.'); } catch (err) { toast(humanError(err), 'err'); }
          }}>
            {i < 0 && <option value="">{cur}</option>}
            {AUDIT_STAGES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}

export default function OfficeWork({ mode }: { mode?: 'new' }) {
  const { id } = useParams();
  const canWrite = useCanWrite();
  const n = Number(id);
  if (id && Number.isInteger(n) && n > 0) return <TaskDetail id={n} />;
  if (mode === 'new') {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold">नवीन लेखापरीक्षण प्रकरण</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">एका संस्थेचे एका वित्तीय वर्षाचे लेखापरीक्षण — कागदपत्रे जोडून लेखापरीक्षा आक्षेपांचा Word मसुदा मिळवा.</p>
        </div>
        {canWrite ? <NewTask /> : <p className="text-sm">आपल्याला या पानावर फक्त पाहण्याची परवानगी आहे.</p>}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">लेखापरीक्षण कक्ष</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">ग्रामपंचायत, पंचायत समिती, जिल्हा परिषद, नगरपंचायत व नगरपरिषद यांचे वित्तीय वर्षनिहाय लेखापरीक्षण व आक्षेप.</p>
        </div>
        {canWrite && <Link to="/new" className="btn-primary"><span aria-hidden="true">➕</span> नवीन प्रकरण</Link>}
      </div>
      <TaskList />
    </div>
  );
}
