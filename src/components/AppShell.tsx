import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-serif text-xl font-semibold text-foreground">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-foreground">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="4" y="6" width="14" height="12" rx="2" />
          <path d="M8 3h10a2 2 0 0 1 2 2v10" />
        </svg>
      </span>
      Studynook
    </Link>
  );
}

export function AppShell({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-5">
        <Logo />
        {right}
      </header>
      <main className="mx-auto max-w-5xl px-5 pb-20">{children}</main>
    </div>
  );
}

export function Loading() {
  return <div className="py-24 text-center text-muted-foreground">Opening your study space…</div>;
}

export function DeckMissing() {
  return (
    <div className="py-24 text-center">
      <h1 className="text-2xl">We couldn't find that deck</h1>
      <Link to="/decks" className="mt-4 inline-block text-primary underline">Back to my decks</Link>
    </div>
  );
}
