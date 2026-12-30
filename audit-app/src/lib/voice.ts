// Voice typing (owner 30.12.2026: a microphone in the case search). Two engines, both turn speech into Marathi text:
//  - 'speech'    the browser's own SpeechRecognition with mr-IN (capability `speech`; claude.ai in Chrome / Edge / Safari)
//  - 'dictation' claude.use('dictation') (capability `dictation`; also the Claude desktop app); 'mr', then 'hi' if not served
// start() of either must run inside the click, so a refused engine is dropped and the next one is used on the next click.
import { useCallback, useEffect, useRef, useState } from 'react';
import { cap } from './artifact/runtime';

interface RecEvent { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }
interface Rec {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: RecEvent) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
export interface Dictation {
  start(o?: { language?: string }): Promise<void>; stop(): Promise<void>;
  onPartial(f: (e: { text: string }) => void): () => void;
  onFinal(f: (e: { text: string }) => void): () => void;
  onState(f: (e: { state: string; reason?: string }) => void): () => void;
}
const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
const DESKTOP_APP = /Electron|Claude\//i.test(navigator.userAgent);
const LANGS = ['mr', 'hi'];

const AGAIN = 'कृपया माईक पुन्हा एकदा दाबावा.';
const NONE = 'या उपकरणावर आवाजाने टाईप करण्याची सोय उपलब्ध नाही. कृपया टाईप करावे.';
const TEXT: Record<string, string> = {
  not_granted: 'मायक्रोफोनची परवानगी मिळाली नाही. ब्राउझरच्या सेटिंगमध्ये मायक्रोफोनला परवानगी द्यावी.',
  no_mic: 'मायक्रोफोन सापडला नाही. कृपया मायक्रोफोन जोडलेला असल्याची खात्री करावी.',
  no_speech: 'आवाज ऐकू आला नाही. कृपया माईक दाबून पुन्हा बोलावे.',
  busy: 'आवाज सेवा सध्या उपलब्ध नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करावा.',
};
/** One line without the full stop the engines add at the end. */
const clean = (t: string) => t.replace(/[।.,?!]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();

/** `onText` gets the whole text of this listening, again and again while the person speaks. */
export function useVoice(onText: (text: string) => void, onProblem: (text: string) => void) {
  const [dict, setDict] = useState<Dictation | null>(null);
  const [speechOk, setSpeechOk] = useState(!!Recognition);
  const [on, setOn] = useState(false);
  const lang = useRef(0);
  const rec = useRef<Rec | null>(null);
  const off = useRef<(() => void) | null>(null); // stops the running session's callbacks
  const cb = useRef({ onText, onProblem });
  cb.current = { onText, onProblem };
  useEffect(() => {
    let live = true;
    void cap('dictation').then(d => { if (live) setDict(d); });
    return () => { live = false; off.current?.(); rec.current?.abort(); };
  }, []);

  const useDictation = !!dict && (DESKTOP_APP || !speechOk);

  const startSpeech = useCallback(() => {
    const r = new Recognition!();
    rec.current = r;
    r.lang = 'mr-IN'; r.interimResults = true; r.continuous = false;
    let heard = false;
    let error = '';
    r.onresult = e => {
      const text = clean(Array.from(e.results, x => x[0].transcript).join(' '));
      if (text) { heard = true; cb.current.onText(text); }
    };
    r.onerror = e => { error = e.error; };
    r.onend = () => {
      rec.current = null;
      setOn(false);
      if (heard || error === 'aborted') return;
      if (error === 'audio-capture') cb.current.onProblem(TEXT.no_mic);
      else if (error === 'not-allowed' || error === 'service-not-allowed' || error === 'language-not-supported' || error === 'network') {
        // the page reloads by itself after the first permission; otherwise the other engine takes the next click
        if (dict) { setSpeechOk(false); cb.current.onProblem(AGAIN); }
        else cb.current.onProblem(error === 'not-allowed' ? TEXT.not_granted : TEXT.busy);
      } else cb.current.onProblem(error && error !== 'no-speech' ? TEXT.busy : TEXT.no_speech);
    };
    try { r.start(); setOn(true); } catch { rec.current = null; cb.current.onProblem(TEXT.busy); }
  }, [dict]);

  const startDictation = useCallback((d: Dictation) => {
    let done = '';
    const offs = [
      d.onFinal(e => { done += e.text; const t = clean(done); if (t) { cb.current.onText(t); void d.stop().catch(() => undefined); } }),
      d.onPartial(e => { const t = clean(`${done} ${e.text}`); if (e.text && t) cb.current.onText(t); }),
      d.onState(e => {
        if (e.state !== 'idle') return;
        end();
        if (e.reason === 'upstream_error' || e.reason === 'rate_limited') cb.current.onProblem(TEXT.busy);
      }),
    ];
    const end = () => { offs.forEach(f => f()); off.current = null; setOn(false); };
    off.current = () => { end(); void d.stop().catch(() => undefined); };
    setOn(true);
    d.start({ language: LANGS[lang.current] }).catch((err: { code?: string }) => {
      end();
      const code = err?.code;
      if (code === 'unavailable') {
        if (lang.current < LANGS.length - 1) { lang.current++; cb.current.onProblem(AGAIN); }
        else { setDict(null); cb.current.onProblem(NONE); }
      } else if (code === 'not_granted') cb.current.onProblem(TEXT.not_granted);
      else if (code === 'no_gesture') cb.current.onProblem(AGAIN);
      else if (code !== 'stopped' && code !== 'dismissed' && code !== 'rate_limited' && code !== 'upstream_error') cb.current.onProblem(TEXT.busy);
    });
  }, []);

  /** Call straight from the click. */
  const toggle = () => {
    if (on) { if (rec.current) rec.current.stop(); else if (dict) void dict.stop().catch(() => undefined); return; }
    if (useDictation) startDictation(dict!);
    else if (Recognition) startSpeech();
  };
  return { available: useDictation || !!Recognition, on, toggle };
}
