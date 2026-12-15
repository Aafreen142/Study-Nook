import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function Logo() {
  return (
    <Link to="/" className="studynook-logo flex items-center gap-2.5 rounded-xl font-serif text-xl font-semibold text-foreground outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
      <img src="/favicon.svg" alt="" width="44" height="44" className="studynook-logo-icon h-11 w-11 shrink-0" />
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
