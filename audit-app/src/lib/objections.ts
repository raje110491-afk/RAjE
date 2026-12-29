// The objections Word file as shown in the case workspace: its objections, its lines (for the comparison) and the
// passage a click points at. Layout = tools/build_audit_objections.py: six tables per objection, the first holding
// क्रमांक | शीर्षक and the value row under "शाखा संकेतांक … गुंतलेली रक्कम".
export interface Objection { no: string; title: string; kalam: string; involved: string; el: HTMLElement }

const clean = (s: string | null | undefined) => (s || '').replace(/\s+/g, ' ').trim();
const topTables = (root: HTMLElement) => Array.from(root.querySelectorAll('table')).filter(t => !t.parentElement?.closest('table'));
const rowsOf = (t: HTMLTableElement) => Array.from(t.rows).map(r => Array.from(r.cells).map(c => clean(c.textContent)));

export function findObjections(root: HTMLElement): Objection[] {
  const out: Objection[] = [];
  for (const t of topTables(root)) {
    const r = rowsOf(t);
    const h = r.findIndex(x => x.some(c => c === 'गुंतलेली रक्कम'));
    if (h < 0 || !r[h + 1] || !r[0] || r[0].length < 2) continue;
    const at = (name: string) => r[h + 1][r[h].indexOf(name)] || '';
    out.push({ no: r[0][0], title: r[0][1], kalam: at('कलम'), involved: at('गुंतलेली रक्कम'), el: t });
  }
  return out;
}
/** The objection an element belongs to: the last one that starts at or before it. */
export function objectionAt(list: Objection[], el: Node): Objection | null {
  let hit: Objection | null = null;
  for (const o of list) {
    if (o.el === el || o.el.contains(el) || o.el.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) hit = o;
    else break;
  }
  return hit;
}
/** A paragraph as the runs of its printed lines (the format puts the numbered points in one paragraph with line breaks). */
function segments(p: HTMLElement): Node[][] {
  const out: Node[][] = [[]];
  const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeName === 'BR') out.push([]);
    else if (n.nodeType === Node.TEXT_NODE) out[out.length - 1].push(n);
  }
  return out;
}
const segText = (s: Node[]) => clean(s.map(n => n.textContent || '').join(''));
/** The line of text a click fell on, with the elements that hold it. */
export function passageAt(target: Element): { text: string; els: HTMLElement[] } | null {
  const p = target.closest('p');
  if (!p) return null;
  const segs = segments(p);
  const s = segs.find(x => x.some(n => target !== p && target.contains(n))) || (segs.length === 1 ? segs[0] : null);
  const text = s ? segText(s) : '';
  return s && text ? { text, els: [...new Set(s.map(n => n.parentElement).filter((e): e is HTMLElement => !!e))] } : null;
}
/** Every printed line with its objection number, in order. */
export function docLines(root: HTMLElement): { no: string; s: string }[] {
  const list = findObjections(root);
  return Array.from(root.querySelectorAll('p')).flatMap(p => {
    const no = objectionAt(list, p)?.no || '';
    return segments(p).map(segText).filter(Boolean).map(s => ({ no, s }));
  });
}
/** "1592251" → "15,92,251" (anything else unchanged). */
export const inr = (s: string) => (/^\d+(\.\d+)?$/.test(s) ? Number(s).toLocaleString('en-IN') : s);
