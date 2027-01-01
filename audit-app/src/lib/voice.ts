// Voice typing (owner 30.12.2026: a microphone in the case search). Two engines, both turn speech into Marathi text:
//  - 'speech'    the browser's own SpeechRecognition with mr-IN (capability `speech`; claude.ai in Chrome / Edge / Safari)
//  - 'dictation' claude.use('dictation') (capability `dictation`; also the Claude desktop app); 'mr', then 'hi' if not served
// The Claude mobile app gives a page neither of them (platform rule). There, and on any phone whose browser refuses or stays
// silent, `keyboard` is true: the button opens the keyboard on the field, and the keyboard's own microphone types into it.
// start() of either must run inside the click, so a refused engine is dropped and the next one is used on the next click.
import { useCallback, useEffect, useRef, useState } from 'react';
import { cap } from './artifact/runtime';

interface RecEvent { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }
interface Rec {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: RecEvent) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; onstart?: (() => void) | null;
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
const IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const PHONE = ANDROID || IOS;
/** A page inside an app (the Claude app), not in a browser: Android WebView "; wv)", iOS web view without "Safari/". */
const IN_APP = (ANDROID && /; wv\)|Claude/i.test(navigator.userAgent)) || (IOS && !/Safari\//.test(navigator.userAgent));
const SILENT_MS = 6000;   // the phone's recognition neither started nor failed
const DEAF_MS = 12000;    // started, but no word came
const LANGS = ['mr', 'hi'];
const REFUSED = ['not-allowed', 'service-not-allowed', 'language-not-supported', 'network'];

const AGAIN = 'कृपया माईक पुन्हा एकदा दाबावा.';
const NONE = 'या उपकरणावर आवाजाने टाईप करण्याची सोय उपलब्ध नाही. कृपया टाईप करावे.';
const TEXT: Record<string, string> = {
  closed: 'माईक बंद झाला आहे. पुढे बोलण्यासाठी माईक पुन्हा दाबावा.',
  not_granted: 'मायक्रोफोनची परवानगी मिळाली नाही. ब्राउझरच्या सेटिंगमध्ये मायक्रोफोनला परवानगी द्यावी.',
  no_mic: 'मायक्रोफोन सापडला नाही. कृपया मायक्रोफोन जोडलेला असल्याची खात्री करावी.',
  busy: 'आवाज सेवा सध्या उपलब्ध नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करावा.',
};
/** One line, digits in English (0-9). */
const tidy = (t: string) => t.replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966)).replace(/\s+/g, ' ').trim();
/** The one listening of the page: a second microphone ends the first. */
let activeKill: (() => void) | null = null;

/** Listens from one press of the button to the next (owner 30.12.2026: "बटन दाबल्यानंतरच बंद"), pauses do not end it.
 *  `onText` gets the whole text of this listening, again and again while the person speaks. */
export function useVoice(onText: (text: string) => void, onProblem: (text: string) => void) {
  const [dict, setDict] = useState<Dictation | null>(null);
  const [speechOk, setSpeechOk] = useState(!!Recognition);
  const [on, setOn] = useState(false);
  const [keyboard, setKeyboard] = useState(IN_APP || (PHONE && !Recognition));
  /** Listening, but nothing heard for a while (phones). The microphone stays on. */
  const [deaf, setDeaf] = useState(false);
  const lang = useRef(0);
  /** The running listening: stop = the button (last words still come), kill = at once, restart = the text so far is dropped. */
  const run = useRef<{ stop: () => void; kill: () => void; restart: () => void } | null>(null);
  const cb = useRef({ onText, onProblem });
  cb.current = { onText, onProblem };
  useEffect(() => {
    let live = true;
    void cap('dictation').then(d => { if (live) setDict(d); });
    // "unavailable" = this view never gets speech (the mobile app); read where the platform offers it
    if (PHONE) void cap('permissions').then(async p => { if (await p?.state?.('speech') === 'unavailable' && live) setKeyboard(true); }).catch(() => undefined);
    return () => { live = false; run.current?.kill(); };
  }, []);

  const useDictation = !!dict && (DESKTOP_APP || !speechOk);

  const startSpeech = useCallback(() => {
    let rec: Rec | null = null;
    let kept = '';      // text of the recognitions that already ended in this listening
    let now = '';       // text of the running one
    let over = false;
    let stopping = false;
    let fails = 0;      // service failures one after the other
    let alive = false;  // the recognition answered at least once
    const timers: number[] = [];
    const toKeyboard = () => { setKeyboard(true); finish(); };
    const heard = () => { timers.forEach(clearTimeout); setDeaf(false); };
    const emit = () => { const t = tidy(`${kept} ${now}`); if (t) cb.current.onText(t); };
    const finish = (problem = '') => {
      if (over) return;
      over = true;
      heard();
      run.current = null;
      if (activeKill === kill) activeKill = null;
      rec?.abort();
      setOn(false);
      if (problem) cb.current.onProblem(problem);
    };
    const kill = () => finish();
    // the browser ends a recognition after a pause: it is started again until the button is pressed
    const listen = () => {
      if (over) return;
      if (stopping) { finish(); return; }
      const r = new Recognition!();
      rec = r;
      r.lang = 'mr-IN'; r.interimResults = true; r.continuous = !ANDROID; // Android repeats earlier words in continuous mode
      let error = '';
      r.onstart = () => { alive = true; };
      r.onresult = e => {
        if (over || rec !== r) return;
        fails = 0;
        alive = true;
        heard();
        now = Array.from(e.results, x => x[0].transcript).join(' ');
        emit();
      };
      r.onerror = e => { alive = true; error = e.error; };
      r.onend = () => {
        if (over || rec !== r) return;
        kept = `${kept} ${now}`; now = '';
        if (stopping) finish();
        else if (!error || error === 'no-speech') window.setTimeout(listen, 150);
        else if (error === 'aborted' && ANDROID && fails++ < 4) window.setTimeout(listen, 600); // the last one was still closing
        else if (error === 'aborted') finish(TEXT.closed);
        else if (error === 'audio-capture') finish(TEXT.no_mic);
        else if (error === 'network' && fails++ < 4 && (kept.trim() || !dict)) window.setTimeout(listen, 1000);
        else if (dict && !kept.trim() && REFUSED.includes(error)) {
          // the page reloads by itself after the first permission; otherwise the other engine takes the next click
          setSpeechOk(false);
          finish(AGAIN);
        } else if (PHONE && !kept.trim() && REFUSED.includes(error)) toKeyboard();
        else finish(error === 'not-allowed' ? TEXT.not_granted : TEXT.busy);
      };
      try { r.start(); } catch { finish(TEXT.busy); }
    };
    run.current = {
      kill,
      stop: () => { stopping = true; try { rec?.stop(); } catch { /* already ended */ } window.setTimeout(kill, 2000); },
      restart: () => { kept = ''; now = ''; const r = rec; rec = null; r?.abort(); window.setTimeout(listen, 150); },
    };
    activeKill = kill;
    setOn(true);
    if (PHONE) timers.push(window.setTimeout(() => { if (!alive) toKeyboard(); }, SILENT_MS), window.setTimeout(() => setDeaf(true), DEAF_MS));
    listen();
  }, [dict]);

  const startDictation = useCallback((d: Dictation) => {
    let done = '';
    const offs = [
      d.onFinal(e => { done += e.text; const t = tidy(done); if (t) cb.current.onText(t); }),
      d.onPartial(e => { const t = tidy(`${done} ${e.text}`); if (e.text && t) cb.current.onText(t); }),
      d.onState(e => {
        if (e.state !== 'idle') return;
        end();
        if (e.reason === 'upstream_error' || e.reason === 'rate_limited') cb.current.onProblem(TEXT.busy);
        else if (e.reason === 'hidden' || e.reason === 'time_limit') cb.current.onProblem(TEXT.closed);
      }),
    ];
    const end = () => { offs.forEach(f => f()); run.current = null; if (activeKill === kill) activeKill = null; setOn(false); };
    const stop = () => void d.stop().catch(() => undefined);
    const kill = () => { end(); stop(); };
    run.current = { stop, kill, restart: () => { done = ''; } };
    activeKill = kill;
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
    if (on) { run.current?.stop(); return; }
    activeKill?.();
    if (useDictation) startDictation(dict!);
    else if (Recognition) startSpeech();
  };
  return { available: useDictation || !!Recognition || keyboard, on, deaf, keyboard: keyboard && !useDictation, toggle, restart: () => run.current?.restart(), kill: () => run.current?.kill() };
}
