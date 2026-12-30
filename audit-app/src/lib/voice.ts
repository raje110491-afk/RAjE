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
const ANDROID = /Android/i.test(navigator.userAgent);
const LANGS = ['mr', 'hi'];
/** Listening goes on until the button is pressed again or this long passes without a word (owner 30.12.2026: more time). */
const SILENCE_MS = 20_000;
const REFUSED = ['not-allowed', 'service-not-allowed', 'language-not-supported', 'network'];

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
    return () => { live = false; off.current?.(); };
  }, []);

  const useDictation = !!dict && (DESKTOP_APP || !speechOk);

  const startSpeech = useCallback(() => {
    let kept = '';      // text of the recognitions that already ended in this listening
    let now = '';       // text of the running one
    let last = Date.now();
    let over = false;
    let started = false;
    const finish = (problem = '') => {
      if (over) return;
      over = true;
      clearInterval(timer);
      off.current = null;
      const r = rec.current;
      rec.current = null;
      r?.abort();
      setOn(false);
      if (problem) cb.current.onProblem(problem);
    };
    const nothing = () => (clean(`${kept} ${now}`) ? '' : TEXT.no_speech);
    // the browser ends a recognition after a short pause: it is started again until SILENCE_MS pass without a word
    const timer = window.setInterval(() => { if (Date.now() - last > SILENCE_MS) finish(nothing()); }, 500);
    const listen = () => {
      if (over) return;
      const r = new Recognition!();
      rec.current = r;
      r.lang = 'mr-IN'; r.interimResults = true; r.continuous = !ANDROID; // Android repeats earlier words in continuous mode
      let error = '';
      r.onresult = e => {
        if (over) return;
        last = Date.now();
        now = Array.from(e.results, x => x[0].transcript).join(' ');
        const text = clean(`${kept} ${now}`);
        if (text) cb.current.onText(text);
      };
      r.onerror = e => { error = e.error; };
      r.onend = () => {
        if (over) return;
        kept = `${kept} ${now}`; now = '';
        if (!error || error === 'no-speech') { window.setTimeout(listen, 150); return; }
        if (error === 'aborted') finish();
        else if (error === 'audio-capture') finish(TEXT.no_mic);
        else if (dict && !kept.trim() && REFUSED.includes(error)) {
          // the page reloads by itself after the first permission; otherwise the other engine takes the next click
          setSpeechOk(false);
          finish(AGAIN);
        } else finish(error === 'not-allowed' ? TEXT.not_granted : TEXT.busy);
      };
      try { r.start(); started = true; } catch { finish(started ? '' : TEXT.busy); }
    };
    off.current = () => finish();
    setOn(true);
    listen();
  }, [dict]);

  const startDictation = useCallback((d: Dictation) => {
    let done = '';
    let last = Date.now();
    const timer = window.setInterval(() => { if (Date.now() - last > SILENCE_MS) void d.stop().catch(() => undefined); }, 500);
    const offs = [
      d.onFinal(e => { last = Date.now(); done += e.text; const t = clean(done); if (t) cb.current.onText(t); }),
      d.onPartial(e => { if (!e.text) return; last = Date.now(); const t = clean(`${done} ${e.text}`); if (t) cb.current.onText(t); }),
      d.onState(e => {
        if (e.state === 'listening') last = Date.now(); // the permission question does not count as silence
        if (e.state !== 'idle') return;
        end();
        if (e.reason === 'upstream_error' || e.reason === 'rate_limited') cb.current.onProblem(TEXT.busy);
      }),
    ];
    const end = () => { clearInterval(timer); offs.forEach(f => f()); off.current = null; setOn(false); };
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

  const stop = () => off.current?.();
  /** Call straight from the click. */
  const toggle = () => {
    if (on) stop();
    else if (useDictation) startDictation(dict!);
    else if (Recognition) startSpeech();
  };
  return { available: useDictation || !!Recognition, on, toggle, stop };
}
