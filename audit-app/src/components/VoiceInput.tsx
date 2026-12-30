// A text field with a microphone (owner 30.12.2026): what is spoken is typed after the text already in the field; the
// microphone closes only when its button is pressed again. Typing by hand meanwhile is kept: later words follow it.
import { useEffect, useRef, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { useVoice } from '../lib/voice';
import { useToast } from './Toast';

interface Voice { /** name of the field, for the button */ what: string; value: string; onChange: (v: string) => void; max?: number; /** speech replaces the text (search) */ replace?: boolean; disabled?: boolean; /** just before listening starts */ onStart?: () => void }

/** For a field with its own layout (the chat box): `typed` for its onChange, the button and the status line. */
export function useVoiceField({ what, value, onChange, max = 100000, replace, disabled, onStart }: Voice): { typed: (v: string) => void; button: ReactNode; status: ReactNode } {
  const toast = useToast();
  const base = useRef('');
  const voice = useVoice(t => {
    const b = base.current;
    onChange(`${b}${b && !/\s$/.test(b) ? ' ' : ''}${t}`.slice(0, max));
  }, t => toast(t, 'err'));
  useEffect(() => { if (disabled) voice.kill(); }, [disabled]); // eslint-disable-line react-hooks/exhaustive-deps
  const name = voice.on ? `बोलणे थांबवा — ${what}` : `बोलून टाईप करा — ${what}`;
  return {
    typed: v => { if (voice.on) { base.current = v; voice.restart(); } onChange(v); },
    button: voice.available && (
      <button type="button" disabled={disabled} className={voice.on ? 'btn-danger shrink-0 !px-3' : 'btn-ghost shrink-0 !px-3'} aria-pressed={voice.on} aria-label={name} title={name}
        onClick={() => { if (!voice.on) { base.current = replace ? '' : value; onStart?.(); } voice.toggle(); }}>
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
      </button>
    ),
    status: <span className={voice.on ? 'mt-1 block text-sm font-semibold text-red-700 dark:text-red-300' : 'sr-only'} role="status">{voice.on ? 'ऐकत आहे… बोलावे. बोलणे पूर्ण झाल्यावर माईक पुन्हा दाबावा.' : ''}</span>,
  };
}

type Extra<T> = Omit<T, 'value' | 'onChange' | 'disabled'>;
export function VoiceInput({ voice, ...rest }: { voice: Voice } & Extra<InputHTMLAttributes<HTMLInputElement>>) {
  const f = useVoiceField(voice);
  return (
    <div>
      <div className="flex gap-2">
        <input {...rest} className="input min-w-0 flex-1" maxLength={voice.max} disabled={voice.disabled} value={voice.value} onChange={e => f.typed(e.target.value)} />
        {f.button}
      </div>
      {f.status}
    </div>
  );
}
export function VoiceTextarea({ voice, ...rest }: { voice: Voice } & Extra<TextareaHTMLAttributes<HTMLTextAreaElement>>) {
  const f = useVoiceField(voice);
  return (
    <div>
      <div className="flex items-start gap-2">
        <textarea {...rest} className="input min-h-[8rem] min-w-0 flex-1" maxLength={voice.max} disabled={voice.disabled} value={voice.value} onChange={e => f.typed(e.target.value)} />
        {f.button}
      </div>
      {f.status}
    </div>
  );
}
