import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Crosshair, Gamepad2, Heart, Rocket, RotateCcw, Trophy, Zap } from "lucide-react";
import { AppShell, DeckMissing, Loading } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useDeck, type Card } from "@/lib/decks";
import { playableCards, shuffle, answerTargets, fireAnswer, initialArcadeState } from "@/lib/arcade";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/game/$id")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Study arcade — Studynook" },
    { name: "description", content: "Pilot your ship and blast the correct answers from your course flashcards." },
    { property: "og:title", content: "Study arcade — Studynook" },
    { property: "og:description", content: "Pilot your ship and blast the correct answers from your course flashcards." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "robots", content: "noindex" },
  ] }),
  component: Game,
});

function Game() {
  const { id } = Route.useParams();
  const deck = useDeck(id);
  if (deck === null) return <AppShell><Loading /></AppShell>;
  if (!deck) return <AppShell><DeckMissing /></AppShell>;
  return <AppShell right={<Button asChild variant="ghost"><Link to="/decks">My decks</Link></Button>}>
    <Arcade key={id} cards={playableCards(deck.cards)} name={deck.name} id={id} />
  </AppShell>;
}

function Arcade({ cards, name, id }: { cards: Card[]; name: string; id: string }) {
  const [order, setOrder] = useState<Card[] | null>(null);
  const [targets, setTargets] = useState<string[]>([]);
  const [lane, setLane] = useState(0);
  const [state, setState] = useState(initialArcadeState);
  const [hit, setHit] = useState(false);
  const [shot, setShot] = useState(false);
  const [feedback, setFeedback] = useState("Aim at the correct answer, then fire!");
  const question = order?.[state.cleared - (hit ? 1 : 0)];
  const won = order !== null && state.cleared === order.length;
  const ended = won || state.lives === 0;
  const canPlay = new Set(cards.map(card => card.back.trim())).size >= 2;

  function start() {
    const next = shuffle(cards);
    setOrder(next); setTargets(next[0] ? answerTargets(next[0], cards) : []);
    setState(initialArcadeState); setLane(0); setHit(false); setShot(false);
    setFeedback("Aim at the correct answer, then fire!");
  }
  function move(delta: number) {
    if (!hit && !ended) { setLane(previous => Math.max(0, Math.min(targets.length - 1, previous + delta))); setShot(false); }
  }
  function fire() {
    const target = targets[lane];
    if (!question || target === undefined || hit || ended) return;
    const next = fireAnswer(state, question, target);
    const correct = next.cleared > state.cleared;
    setState(next); setHit(correct); setShot(true);
    setFeedback(correct ? "Direct hit! Answer cleared." : `Miss! One life lost. Try again. Correct answer: ${question.back}`);
  }
  function nextWave() {
    const next = order?.[state.cleared];
    if (!next) return;
    setTargets(answerTargets(next, cards)); setLane(0); setHit(false); setShot(false);
    setFeedback("Aim at the correct answer, then fire!");
  }
  useEffect(() => {
    if (!order || ended) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest("button, input, textarea, a, [contenteditable]")) return;
      if (event.repeat) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") { event.preventDefault(); move(event.key === "ArrowLeft" ? -1 : 1); }
      if (event.code === "Space") { event.preventDefault(); if (hit) nextWave(); else fire(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [order, ended, hit, lane, targets, state, question]);

  return <section className="mx-auto max-w-3xl space-y-5 pt-5">
    <div className="text-center"><p className="mb-2 break-words text-sm text-muted-foreground">{name}</p><h1 className="text-4xl">Study arcade</h1><p className="mt-3 text-muted-foreground">Pilot your ship. Blast the right answer. Power up your knowledge.</p></div>
    {!order ? <div className="space-y-5 rounded-3xl border bg-card p-8 text-center shadow-(--shadow-soft)">
      <Gamepad2 className="mx-auto h-14 w-14 text-primary" /><h2 className="text-2xl">Ready, study, launch!</h2>
      <p className="text-muted-foreground">Each flashcard is a wave. Move your ship beneath the correct answer and fire. You have three lives — correct hits build a bonus streak!</p>
      <div className="grid grid-cols-3 gap-3 rounded-2xl bg-muted p-4 text-sm"><span>100+ points<br />per hit</span><span>3 lives<br />per game</span><span>{cards.length} waves<br />from your deck</span></div>
      <p className="text-sm text-muted-foreground">Arrow keys to move · Space to fire · Touch controls below the arena</p>
      <p className="text-xs text-muted-foreground">No extra AI generation. Game scores last for this play only; study mastery stays unchanged.</p>
      {canPlay ? <Button size="lg" className="rounded-full" onClick={start}>Launch arcade</Button> : <p>Add at least two complete cards with different answers to launch.</p>}
    </div> : ended ? <div className="space-y-5 rounded-3xl border bg-card p-8 text-center shadow-(--shadow-soft)">
      <Trophy className="mx-auto h-14 w-14 text-primary" /><h2 className="text-3xl">{won ? "Mission complete!" : "Out of lives — not out of potential."}</h2>
      <p className="font-mono text-4xl text-primary">{state.score} points</p><p>{state.cleared} / {order.length} waves cleared</p>
      <p role="status" className="break-words text-muted-foreground">{won ? "You blasted through your deck. Nicely done!" : feedback}</p>
      <Button onClick={start} className="rounded-full"><RotateCcw className="h-4 w-4" /> Play again</Button>
    </div> : question && <>
      <div className="grid grid-cols-3 gap-2 rounded-2xl border bg-card p-4 text-center font-mono text-sm"><div><span className="block text-xs text-muted-foreground">SCORE</span>{state.score}</div><div><span className="block text-xs text-muted-foreground">WAVE</span>{Math.min(state.cleared + (hit ? 0 : 1), order.length)} / {order.length}</div><div><span className="block text-xs text-muted-foreground">LIVES</span><span aria-label={`${state.lives} lives`} className="flex justify-center gap-1">{[0, 1, 2].map(i => <Heart key={i} aria-hidden="true" className={cn("h-4 w-4", i < state.lives ? "fill-primary text-primary" : "text-muted-foreground/30")} />)}</span></div></div>
      <div className="rounded-2xl border bg-card p-5 text-center"><p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">{question.topic} · Target question</p><h2 className="break-words text-xl">{question.front}</h2></div>
      <div className="relative overflow-hidden rounded-3xl border-2 border-primary/30 bg-secondary/40 p-3 sm:p-6" aria-label="Arcade arena">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(var(--primary) 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        <div className="relative grid gap-2 sm:gap-4" style={{ gridTemplateColumns: `repeat(${targets.length}, minmax(0, 1fr))` }}>
          {targets.map((target, index) => <div key={target} className="flex flex-col items-center">
            <button type="button" aria-label={`Aim at answer ${index + 1}: ${target}`} aria-pressed={lane === index} disabled={hit} onClick={() => { setLane(index); setShot(false); }} className={cn("min-h-32 w-full break-words rounded-2xl border-2 bg-card p-3 text-center text-sm shadow-(--shadow-soft) focus-visible:outline-2 focus-visible:outline-ring sm:text-base", lane === index ? "border-primary" : "border-border", hit && lane === index && "border-success bg-success/15")}>
              <Crosshair aria-hidden="true" className="mx-auto mb-2 h-5 w-5 text-primary" />{target}
            </button>
            <div aria-hidden="true" className="flex h-24 items-center justify-center">{shot && lane === index && <div className={cn("h-20 w-1 rounded-full", hit ? "bg-success" : "bg-destructive")} />}</div>
            <div aria-hidden="true" className="flex h-16 items-center justify-center">{lane === index && <Rocket className="h-12 w-12 -rotate-45 fill-primary/20 text-primary" />}</div>
          </div>)}
        </div>
      </div>
      <p role="status" className="break-words text-center text-sm font-medium text-primary">{feedback}{state.streak > 1 && hit ? ` ${state.streak}-hit streak!` : ""}</p>
      {hit ? <Button size="lg" className="w-full rounded-full" onClick={nextWave}>Next wave</Button> : <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3"><Button size="lg" variant="outline" aria-label="Move left" disabled={lane === 0} onClick={() => move(-1)}><ArrowLeft className="h-5 w-5" /></Button><Button size="lg" className="rounded-full" onClick={fire}><Zap className="h-5 w-5" /> Fire!</Button><Button size="lg" variant="outline" aria-label="Move right" disabled={lane === targets.length - 1} onClick={() => move(1)}><ArrowRight className="h-5 w-5" /></Button></div>}
      <p className="text-center text-xs text-muted-foreground">Tap a target to aim, then Fire! · Arrow keys + Space also work when no button is focused.</p>
      <Button variant="ghost" onClick={start}><RotateCcw className="h-4 w-4" /> Restart game</Button>
    </>}
    <div className="text-center"><Button asChild variant="outline" className="rounded-full"><Link to="/deck/$id" params={{ id }}>Back to deck</Link></Button></div>
  </section>;
}
