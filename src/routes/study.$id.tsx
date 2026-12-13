import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Lightbulb, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { AppShell, DeckMissing, Loading } from "@/components/AppShell";
import { masteredPct, updateDeck, useDeck } from "@/lib/decks";
import { applyAnswer, isMastered, nextQueue, sessionOrder } from "@/lib/srs";
import { recordReview } from "@/lib/history";
import { getAllDecks } from "@/lib/decks";

export const Route = createFileRoute("/study/$id")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Study — Studynook" },
      { name: "description", content: "Study your flashcards one at a time with spaced repetition." },
      { property: "og:title", content: "Study — Studynook" },
      { property: "og:description", content: "Study your flashcards one at a time with spaced repetition." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Study,
});

function Study() {
  const { id } = Route.useParams();
  const deck = useDeck(id);
  const [queue, setQueue] = useState<string[] | null>(null);
  const [total, setTotal] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [hint, setHint] = useState(false);
  const [stats, setStats] = useState({ got: 0, learning: 0, firstTry: new Set<string>(), missed: new Set<string>() });
  const started = useRef(false);

  const start = useCallback(() => {
    if (!deck) return;
    const q = sessionOrder(deck.cards);
    setQueue(q);
    setTotal(q.length);
    setFlipped(false);
    setHint(false);
    setStats({ got: 0, learning: 0, firstTry: new Set(), missed: new Set() });
  }, [deck]);

  useEffect(() => {
    if (deck && !started.current) {
      started.current = true;
      start();
    }
  }, [deck, start]);

  const currentId = queue?.[0];
  const card = deck?.cards.find((c) => c.id === currentId);

  const answer = useCallback(
    (gotIt: boolean) => {
      if (!card || !flipped) return;
      updateDeck(id, (d) => ({ ...d, cards: d.cards.map((c) => (c.id === card.id ? { ...c, progress: applyAnswer(c.progress, gotIt) } : c)) }));
      const all = getAllDecks().flatMap((d) => d.cards);
      recordReview(all.filter((c) => isMastered(c.progress)).length, all.length);
      setStats((s) => {
        const missed = new Set(s.missed);
        const firstTry = new Set(s.firstTry);
        if (!gotIt) missed.add(card.id);
        else if (!missed.has(card.id)) firstTry.add(card.id);
        return { got: s.got + (gotIt ? 1 : 0), learning: s.learning + (gotIt ? 0 : 1), missed, firstTry };
      });
      setQueue((q) => {
        const next = nextQueue(q ?? [], gotIt);
        if (next.length === 0) updateDeck(id, (d) => ({ ...d, sessions: d.sessions + 1 }));
        return next;
      });
      setFlipped(false);
      setHint(false);
    },
    [card, flipped, id],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Space") { e.preventDefault(); setFlipped((f) => !f); }
      else if (e.key === "1") answer(false);
      else if (e.key === "2") answer(true);
      else if (e.key === "h" || e.key === "H") setHint(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer]);

  if (deck === null) return <AppShell><Loading /></AppShell>;
  if (!deck) return <AppShell><DeckMissing /></AppShell>;

  const back = <Button asChild variant="ghost"><Link to="/deck/$id" params={{ id }}>Back to deck</Link></Button>;

  if (deck.cards.length === 0) return <AppShell right={back}><p className="py-24 text-center text-muted-foreground">This deck has no cards yet.</p></AppShell>;
  if (queue === null) return <AppShell right={back}><Loading /></AppShell>;

  if (queue.length === 0) {
    return (
      <AppShell right={back}>
        <div className="mx-auto max-w-lg rounded-3xl border bg-card p-8 text-center shadow-(--shadow-soft)">
          <Sparkles className="mx-auto h-10 w-10 text-warm" />
          <h1 className="mt-3 text-3xl">Session complete</h1>
          <p className="mt-2 text-muted-foreground">Nice, steady work. Every review makes it stick.</p>
          <dl className="mt-6 grid grid-cols-3 gap-3">
            <Stat label="Cards" value={total} />
            <Stat label="Right first time" value={stats.firstTry.size} />
            <Stat label="Needed practice" value={stats.missed.size} />
          </dl>
          <p className="mt-6 text-sm text-muted-foreground">Deck mastery is now <span className="font-semibold text-primary">{masteredPct(deck)}%</span></p>
          <div className="mt-6 grid gap-2 sm:flex sm:justify-center">
            <Button className="rounded-full" onClick={start}><RotateCcw className="h-4 w-4" /> Study again</Button>
            <Button asChild variant="secondary" className="rounded-full"><Link to="/quiz/$id" params={{ id }}>Take a quiz</Link></Button>
          </div>
        </div>
      </AppShell>
    );
  }

  const done = total - new Set(queue).size;
  return (
    <AppShell right={back}>
      <div className="mx-auto max-w-xl">
        <div className="mb-5 flex items-center gap-3">
          <Progress value={(done / total) * 100} className="h-2" />
          <span className="shrink-0 text-sm text-muted-foreground">{done} / {total}</span>
        </div>
        {card && (
          <button type="button" aria-label={flipped ? "Show front" : "Flip card"} className="flip-scene block h-80 w-full sm:h-96" onClick={() => setFlipped((f) => !f)}>
            <div className="flip-card relative h-full w-full" data-flipped={flipped}>
              <Face label="Question" topic={card.topic} text={card.front} />
              <Face label="Answer" topic={card.topic} text={card.back} back />
            </div>
          </button>
        )}
        {flipped ? (
          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button size="lg" variant="outline" className="h-14 rounded-full border-warm text-base" onClick={() => answer(false)}>Still learning <kbd className="ml-1 text-xs text-muted-foreground">1</kbd></Button>
            <Button size="lg" className="h-14 rounded-full bg-success text-base text-success-foreground hover:bg-success/90" onClick={() => answer(true)}>Got it <kbd className="ml-1 text-xs opacity-70">2</kbd></Button>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center gap-3">
            {hint && card ? (
              <p className="rounded-full bg-muted px-4 py-2 text-sm" aria-live="polite">Hint: starts with <span className="font-serif text-lg font-semibold text-primary">{card.back.trim().charAt(0).toUpperCase()}</span></p>
            ) : (
              <Button variant="outline" className="rounded-full" onClick={() => setHint(true)}><Lightbulb className="h-4 w-4" /> Hint <kbd className="ml-1 text-xs text-muted-foreground">H</kbd></Button>
            )}
            <p className="text-center text-sm text-muted-foreground">Tap the card or press <kbd className="rounded border px-1.5">space</kbd> to flip</p>
          </div>
        )}
        <p className="mt-4 text-center text-xs text-muted-foreground">{stats.got} got it · {stats.learning} still learning</p>
      </div>
    </AppShell>
  );
}

function Face({ label, topic, text, back }: { label: string; topic: string; text: string; back?: boolean }) {
  return (
    <div className={`flip-face absolute inset-0 flex flex-col rounded-3xl border p-6 shadow-(--shadow-soft) ${back ? "flip-back bg-secondary" : "bg-card"}`}>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="uppercase tracking-wider">{label}</span>
        <Badge variant="outline" className="font-normal">{topic}</Badge>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-auto">
        <p className={back ? "text-lg" : "font-serif text-2xl sm:text-3xl"}>{text}</p>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-muted p-3">
      <dd className="font-serif text-2xl">{value}</dd>
      <dt className="text-xs text-muted-foreground">{label}</dt>
    </div>
  );
}
