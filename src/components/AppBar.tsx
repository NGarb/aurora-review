import type { ReactNode } from 'react';
import { resetDemo } from '../mockApi';

async function reset() {
  await resetDemo();
  window.location.reload();
}

export function Logo({ className = 'size-7' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <rect width="24" height="24" rx="6" fill="#ffffff" fillOpacity=".1" />
      <path d="M5 17c2-6 4.5-9 7-9s5 3 7 9" fill="none" stroke="#5eead4" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M8.5 17c1-3 2.2-4.5 3.5-4.5s2.5 1.5 3.5 4.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export const initials = (name: string) => name.split(/[\s.]+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

/** The bar on every screen: brand, where you are (crumbs), who is signed in. `children` replaces the signed-in chip (the workspace puts its role switch there). */
export function AppBar({ user, crumbs, children }: { user: { name: string; role: string }; crumbs?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex h-12 shrink-0 items-center gap-4 bg-accent-dark px-4 text-sm text-white">
      <span className="flex items-center gap-2.5">
        <Logo />
        <span className="font-semibold tracking-tight">Aurora Bank</span>
        <span className="h-4 w-px bg-white/25" />
        {crumbs ?? <span className="text-white/70">Deal review</span>}
      </span>
      <span className="flex-1" />
      <button onClick={reset} className="rounded px-2 py-1 text-xs text-white/60 hover:bg-white/10 hover:text-white">Reset demo</button>
      {children ?? <span className="flex items-center gap-2" aria-label={`Signed in as ${user.name}, ${user.role}`}>
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-white/15 text-xs font-semibold">{initials(user.name)}</span>
        <span aria-hidden="true" className="leading-tight">
          <span className="block text-xs font-medium">{user.name}</span>
          <span className="block text-[12px] text-white/60">{user.role}</span>
        </span>
      </span>}
    </div>
  );
}
