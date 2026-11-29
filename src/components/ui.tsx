import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import type { DealStatus } from '../types';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
const variants: Record<Variant, string> = {
  primary: 'bg-accent text-white hover:bg-accent-dark disabled:bg-zinc-300 disabled:text-zinc-500',
  secondary: 'bg-white text-zinc-800 border border-zinc-300 hover:bg-zinc-50 disabled:text-zinc-400',
  ghost: 'text-zinc-700 hover:bg-zinc-100 disabled:text-zinc-400',
  danger: 'bg-white text-conflict border border-orange-300 hover:bg-orange-50 disabled:text-zinc-400',
};

export function Button({ variant = 'secondary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...p}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    />
  );
}

export type Tone = 'ok' | 'conflict' | 'review' | 'missing' | 'accent' | 'neutral';
const tones: Record<Tone, string> = {
  ok: 'text-ok bg-emerald-50 border-emerald-200',
  conflict: 'text-conflict bg-orange-50 border-orange-200',
  review: 'text-review bg-amber-50 border-amber-200',
  missing: 'text-missing bg-zinc-100 border-zinc-300',
  accent: 'text-accent bg-blue-50 border-blue-200',
  neutral: 'text-zinc-700 bg-white border-zinc-300',
};

/** Status is never colour alone: icon + label, always. */
export function Badge({ tone, icon, children, className = '' }: { tone: Tone; icon: string; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-px text-[12px] font-semibold uppercase tracking-wide whitespace-nowrap ${tones[tone]} ${className}`}>
      <Glyph g={icon} className="size-3" />
      {children}
    </span>
  );
}

const dealTone: Record<DealStatus, [Tone, string]> = {
  Draft: ['missing', '○'],
  'In review': ['accent', '◐'],
  'Awaiting approval': ['review', '◷'],
  Returned: ['conflict', '↶'],
  Approved: ['ok', '✓'],
  Submitted: ['ok', '✓✓'],
};
export function DealStatusBadge({ status }: { status: DealStatus }) {
  const [tone, icon] = dealTone[status];
  return <Badge tone={tone} icon={icon}>{status}</Badge>;
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('textarea, input, button:not([data-close])')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prev?.focus();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`flex max-h-[90vh] w-full flex-col rounded-lg bg-white shadow-xl ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <button data-close onClick={onClose} className="rounded p-1 text-zinc-500 hover:bg-zinc-100" aria-label="Close"><Glyph g="×" /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

const dot = (r: number, fill = true) => <circle cx="12" cy="12" r={r} fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} />;
// The app's status and action symbols as inline SVG (Lucide-style strokes), keyed by the character the data and labels use.
const glyphs: Record<string, ReactNode> = {
  '✓': <path d="M20 6 9 17l-5-5" />,
  '✓✓': <><path d="M18 6 7 17l-5-5" /><path d="m22 10-7.5 7.5L13 16" /></>,
  '›': <path d="m9 18 6-6-6-6" />,
  '‹': <path d="m15 18-6-6 6-6" />,
  '▾': <path d="m6 9 6 6 6-6" />,
  '←': <><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></>,
  '↗': <><path d="M7 7h10v10" /><path d="M7 17 17 7" /></>,
  '×': <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
  '+': <><path d="M5 12h14" /><path d="M12 5v14" /></>,
  '–': <path d="M7 12h10" />,
  '◷': <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  '↶': <><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  '✉': <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></>,
  '★': <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2L7 14.2 2 9.3l6.9-1z" fill="currentColor" />,
  '●': dot(5),
  '○': dot(5, false),
  '◐': <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" /></>,
  '⇄': <><path d="m16 3 4 4-4 4" /><path d="M20 7H4" /><path d="m8 21-4-4 4-4" /><path d="M4 17h16" /></>,
  '?': <><circle cx="12" cy="12" r="9" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></>,
  '!': <><path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3" /><path d="M12 9v4" /><path d="M12 17h.01" /></>,
  '⋯': <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  '◌': <path d="M21 12a9 9 0 1 1-6.2-8.6" />,
  '📎': <path d="m21.4 11-9.2 9.2a6 6 0 0 1-8.5-8.5l8.6-8.6a4 4 0 1 1 5.7 5.7l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.5-8.5" />,
};

/** An icon from the set above; falls back to the character itself. */
export function Glyph({ g, className = '' }: { g: string; className?: string }) {
  const d = glyphs[g];
  if (!d) return <span aria-hidden="true" className={className}>{g}</span>;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
      className={`inline-block size-[1.1em] shrink-0 align-[-0.15em] ${className}`}>{d}</svg>
  );
}

export const Skeleton = ({ className = '' }: { className?: string }) => <div aria-hidden="true" className={`animate-pulse rounded bg-zinc-200 ${className}`} />;

export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtDateTime = (iso: string) => `${fmtDate(iso)}, ${fmtTime(iso)}`; // with the year: deals run across years
