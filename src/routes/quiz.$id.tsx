import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Loader2, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AppShell, DeckMissing, Loading } from "@/components/AppShell";
import { updateDeck, useDeck } from "@/lib/decks";
import { generateQuiz, type QuizQuestion } from "@/lib/flashcards.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/quiz/$id")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Quiz — Studynook" },
      { name: "description", content: "A 10-question multiple-choice quiz from your deck." },
      { property: "og:title", content: "Quiz — Studynook" },
      { property: "og:description", content: "A 10-question multiple-choice quiz from your deck." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Quiz,
});

function Quiz() {
  const { id } = Route.useParams();
  const deck = useDeck(id);
  const gen = useServerFn(generateQuiz);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [picked, setPicked] = useState<number | null>(null);

  const m = useMutation({
    mutationFn: () => gen({ data: { cards: (deck?.cards ?? []).map(({ front, back, topic }) => ({ front, back, topic })), sourceText: deck?.sourceText ?? "" } }),
    onSuccess: (r) => { setQuestions(r.error ? null : r.questions); setAnswers([]); setPicked(null); },
  });

  if (deck === null) return <AppShell><Loading /></AppShell>;
  if (!deck) return <AppShell><DeckMissing /></AppShell>;
  const back = <Button asChild variant="ghost"><Link to="/deck/$id" params={{ id }}>Back to deck</Link></Button>;

  if (!questions || questions.length === 0) {
    const err = m.data?.error ?? (m.data && m.data.questions.length === 0 ? "We couldn't build a quiz from this deck yet." : m.isError ? "Something went wrong. Please try again." : null);
    return (
      <AppShell right={back}>
        <div className="mx-auto max-w-lg rounded-3xl border bg-card p-8 text-center shadow-(--shadow-soft)">
          <h1 className="text-3xl">Quiz yourself</h1>
          <p className="mt-2 text-muted-foreground">10 multiple-choice questions from <span className="font-medium text-foreground">{deck.name}</span>.</p>
          {err && <p className="mt-4 text-sm text-destructive">{err}</p>}
          <Button size="lg" className="mt-6 rounded-full" disabled={m.isPending || deck.cards.length === 0} onClick={() => m.mutate()}>
            {m.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Writing your quiz…</> : "Start quiz"}
          </Button>
        </div>
      </AppShell>
    );
  }

  const idx = answers.length;
  if (idx >= questions.length) {
    const score = questions.filter((q, i) => answers[i] === q.correctIndex).length;
    const missed = questions.map((q, i) => ({ q, a: answers[i] ?? -1 })).filter((x) => x.a !== x.q.correctIndex);
    return (
      <AppShell right={back}>
        <div className="mx-auto max-w-xl space-y-6">
          <div className="rounded-3xl border bg-card p-8 text-center shadow-(--shadow-soft)">
            <p className="text-sm uppercase tracking-wider text-muted-foreground">Your score</p>
            <h1 className="mt-1 text-5xl">{score} / {questions.length}</h1>
            <p className="mt-3 text-muted-foreground">
              {score === questions.length ? "Perfect — you really know this." : score >= questions.length * 0.7 ? "Great work. A few to brush up on below." : "Good start. Review the ones below and try again."}
            </p>
            <div className="mt-6 grid gap-2 sm:flex sm:justify-center">
              <Button className="rounded-full" onClick={() => m.mutate()} disabled={m.isPending}>
                {m.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} New quiz
              </Button>
              <Button asChild variant="secondary" className="rounded-full"><Link to="/study/$id" params={{ id }}>Study cards</Link></Button>
            </div>
          </div>
          {missed.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl">Questions to review</h2>
              {missed.map(({ q, a }, i) => (
                <div key={i} className="rounded-2xl border bg-card p-4">
                  <p className="font-medium">{q.question}</p>
                  {a >= 0 && <p className="mt-2 flex gap-2 text-sm text-muted-foreground"><X className="mt-0.5 h-4 w-4 shrink-0 text-destructive" /> Your answer: {q.options[a]}</p>}
                  <p className="mt-1 flex gap-2 text-sm"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" /> Correct: {q.options[q.correctIndex]}</p>
                </div>
              ))}
            </section>
          )}
        </div>
      </AppShell>
    );
  }

  const q = questions[idx]!;
  const next = () => {
    if (picked === null) return;
    const all = [...answers, picked];
    setAnswers(all);
    setPicked(null);
    if (all.length === questions.length) {
      const score = questions.filter((qq, i) => all[i] === qq.correctIndex).length;
      updateDeck(id, (d) => ({ ...d, lastQuizScore: score }));
    }
  };
  return (
    <AppShell right={back}>
      <div className="mx-auto max-w-xl">
        <div className="mb-5 flex items-center gap-3">
          <Progress value={(idx / questions.length) * 100} className="h-2" />
          <span className="shrink-0 text-sm text-muted-foreground">Question {idx + 1} of {questions.length}</span>
        </div>
        <div className="rounded-3xl border bg-card p-6 shadow-(--shadow-soft)">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{q.topic}</p>
          <h1 className="mt-2 text-2xl">{q.question}</h1>
          <div className="mt-5 space-y-2" role="radiogroup" aria-label="Answers">
            {q.options.map((o, i) => (
              <button key={i} type="button" role="radio" aria-checked={picked === i} onClick={() => setPicked(i)}
                className={cn("w-full rounded-xl border p-4 text-left transition", picked === i ? "border-primary bg-secondary" : "hover:bg-muted")}>
                {o}
              </button>
            ))}
          </div>
          <Button size="lg" className="mt-6 w-full rounded-full" disabled={picked === null} onClick={next}>
            {idx + 1 === questions.length ? "See my score" : "Next question"}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
