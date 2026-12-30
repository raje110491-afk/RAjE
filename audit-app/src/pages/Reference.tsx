// संदर्भ साहित्य: the auditor's own reference documents (GRs, Acts, accounts codes, checklists). Uploading starts no audit.
// The files wait here until they are put in library/ (AUDIT_CONTRACT.md "Reference documents"); from then on every audit
// reads them there, and the copy on the page may be removed.
import { useCallback, useEffect, useState, useSyncExternalStore, type FormEvent } from 'react';
import { api, humanError } from '../lib/api';
import { artifactRefUpload, getStorageTick, subscribeStorage } from '../lib/artifact/api';
import { uploadProblem } from '../lib/office';
import { UPLOAD_MAX_MB } from '../lib/limits';
import { useCanWrite } from '../lib/auth';
import { AUDIT_BODY_TYPES, auditBodyOf, REF_KINDS } from '../lib/constants';
import { fmtBytes, fmtDate } from '../lib/format';
import type { RefFile } from '../lib/types';
import { useToast } from '../components/Toast';
import { Chip, Empty, Field, Modal, Progress, Section, Spinner } from '../components/ui';
import { FilePick } from './OfficeWork';

const MAX = 100;
const ACCEPT = '.zip,.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.tif,.tiff';
const ALL_BODIES = 'सर्व संस्था';

export default function Reference() {
  const toast = useToast();
  const canWrite = useCanWrite();
  const [rows, setRows] = useState<RefFile[] | null>(null);
  const [kind, setKind] = useState('');
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [prog, setProg] = useState<{ n: number; of: number; name: string; pct: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<RefFile | null>(null);
  const load = useCallback(() => api<RefFile[]>('/api/refs').then(setRows, e => { setRows(r => r || []); toast(humanError(e), 'err'); }), [toast]);
  const tick = useSyncExternalStore(subscribeStorage, getStorageTick); // also after a removal in "जागा रिकामी करा"
  useEffect(() => { void load(); }, [load, tick]);
  useEffect(() => {
    if (!busy) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', stay);
    return () => window.removeEventListener('beforeunload', stay);
  }, [busy]);

  async function upload(e: FormEvent) {
    e.preventDefault();
    if (!kind) return toast('कृपया साहित्याचा प्रकार निवडावा.', 'err');
    if (!files.length) return toast('कृपया फाइल्स निवडाव्यात.', 'err');
    setBusy(true);
    let done = 0, same = 0;
    const left: File[] = [];
    let why = '';
    try {
      const problem = await uploadProblem(files, Infinity); // only the free space of the page limits them together
      if (problem) { toast(problem, 'err'); return; }
      for (const [i, f] of files.entries()) {
        const at = { n: i + 1, of: files.length, name: f.name };
        setProg({ ...at, pct: 0 });
        try {
          const r = await artifactRefUpload(kind, body, f, pct => setProg({ ...at, pct }));
          if (r.duplicate) same++; else done++;
        } catch (err) { left.push(f); why ||= `${f.name}: ${humanError(err)}`; } // the others go on
      }
      setFiles(left);
      if (done || same) toast(`${done} फाइल्स अपलोड झाल्या.${same ? ` ${same} फाइल्स आधीच असल्याने पुन्हा घेतल्या नाहीत.` : ''}`);
      if (left.length) toast(`${left.length} फाइल्स अपलोड झाल्या नाहीत; त्या यादीत राहिल्या आहेत. ${why}`, 'err');
    } catch (err) { toast(humanError(err), 'err'); } finally {
      setProg(null);
      setBusy(false);
      void load();
    }
  }
  async function remove(r: RefFile) {
    setBusy(true);
    try { await api(`/api/refs/${r.id}`, { method: 'DELETE' }); toast('फाइल पेजवरून काढली.'); } catch (e) { toast(humanError(e), 'err'); }
    setBusy(false);
    setDel(null);
    void load();
  }

  const onPage = (r: RefFile) => !!(r.asset_id || r.asset_parts?.length);
  const waiting = (rows || []).filter(r => !r.library_path).length;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">संदर्भ साहित्य</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">शासन निर्णय, अधिनियम, लेखासंहिता व तपासणी सूची येथे अपलोड कराव्यात. ZIP फाइलही थेट अपलोड करता येते. यातून लेखापरीक्षण सुरू होत नाही.</p>
      </div>
      {canWrite && (
        <Section title="📎 अपलोड करा">
          <form className="space-y-4" onSubmit={e => void upload(e)}>
            <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
              <Field label="साहित्याचा प्रकार">
                <select className="input" aria-label="साहित्याचा प्रकार" value={kind} onChange={e => setKind(e.target.value)}>
                  <option value="">— निवडावे —</option>
                  {REF_KINDS.map(k => <option key={k.id} value={k.id}>{k.label}</option>)}
                </select>
              </Field>
              <Field label="कोणत्या संस्थेसाठी">
                <select className="input" aria-label="कोणत्या संस्थेसाठी" value={body} onChange={e => setBody(e.target.value)}>
                  <option value="">{ALL_BODIES}</option>
                  {AUDIT_BODY_TYPES.map(b => <option key={b.id} value={b.id}>{b.label}</option>)}
                </select>
              </Field>
            </fieldset>
            {!busy && <FilePick label="फाइल्स" hint={`ZIP, PDF, Word, Excel, JPG, PNG, TIF — प्रत्येक फाइल ${UPLOAD_MAX_MB} MB पर्यंत, एका वेळी जास्तीत जास्त ${MAX} फाइल्स. ZIP मधील सर्व फाइल्स व विभागनिहाय फोल्डर तसेच घेतले जातील.`} files={files} onChange={setFiles} max={MAX} accept={ACCEPT} />}
            {prog && (
              <div role="status" className="space-y-1 text-sm">
                <div className="break-all">{prog.n}/{prog.of} — {prog.name}</div>
                <Progress pct={prog.pct} active label="अपलोड" />
                <div>अपलोड पूर्ण होईपर्यंत हे पेज बंद करू नये.</div>
              </div>
            )}
            <button type="submit" className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />} अपलोड करा</button>
          </form>
        </Section>
      )}
      <Section title={`अपलोड केलेले साहित्य (${rows?.length ?? 0})`}>
        {!rows ? <Spinner /> : !rows.length ? <Empty icon="📚" title="अजून संदर्भ साहित्य अपलोड केलेले नाही" /> : (
          <>
            {waiting > 0 && <p className="mb-3 rounded-lg bg-amber-100 p-2 text-sm text-amber-950 dark:bg-amber-900/40 dark:text-amber-100">{waiting} फाइल्स ग्रंथालयात ठेवणे बाकी आहे. सर्व अपलोड झाल्यावर Claude ला चॅटमध्ये "संदर्भ साहित्य अपलोड झाले" असे कळवावे. ग्रंथालयात ठेवल्यानंतरच त्या लेखापरीक्षणात वापरल्या जातील.</p>}
            <ul className="divide-y divide-slate-200 dark:divide-navy-800">
              {rows.map(r => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-[12rem] flex-1">
                    <div className="break-all font-semibold">{r.original_name}</div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">{REF_KINDS.find(k => k.id === r.kind)?.label} • {r.body_type ? auditBodyOf(r.body_type)?.label : ALL_BODIES} • {fmtBytes(r.size_bytes)}{r.zip_files ? ` • ZIP मध्ये ${r.zip_files} फाइल्स` : ''} • {fmtDate(r.created_at)}</div>
                    {r.note && <div className="text-sm">{r.note}</div>}
                  </div>
                  <Chip tone={r.library_path ? 'green' : 'amber'}>{r.library_path ? 'ग्रंथालयात आहे' : 'ग्रंथालयात ठेवणे बाकी'}</Chip>
                  {canWrite && onPage(r) && <button type="button" className="btn-ghost" disabled={busy} aria-label={`पेजवरून काढा — ${r.original_name}`} onClick={() => setDel(r)}>काढा</button>}
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
      {del && (
        <Modal open onClose={() => { if (!busy) setDel(null); }} title="फाइल पेजवरून काढायची?">
          <p className="break-all font-semibold">{del.original_name}</p>
          <p className="mt-2">{del.library_path ? 'ही फाइल ग्रंथालयात आहे; तेथील प्रत कायम राहील. पेजवरील जागा रिकामी होईल.' : 'ही फाइल अजून ग्रंथालयात ठेवलेली नाही. काढल्यास ती परत आणता येणार नाही.'}</p>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn-ghost" disabled={busy} onClick={() => setDel(null)}>नको</button>
            <button type="button" className="btn-primary !bg-red-700 hover:!bg-red-800" disabled={busy} onClick={() => void remove(del)}>काढा</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
