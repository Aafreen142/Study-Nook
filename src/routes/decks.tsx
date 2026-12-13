import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AppShell, Loading } from "@/components/AppShell";
import { ProgressChart } from "@/components/ProgressChart";
import { masteredPct, useDecks } from "@/lib/decks";

export const Route = createFileRoute("/decks")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "My decks — Studynook" },
      { name: "description", content: "Your flashcard decks, made from your own course materials." },
      { property: "og:title", content: "My decks — Studynook" },
      { property: "og:description", content: "Your flashcard decks, made from your own course materials." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MyDecks,
});

function MyDecks() {
  const decks = useDecks();
  return (
    <AppShell
      right={
        <Button asChild className="rounded-full">
          <Link to="/new"><Plus className="h-4 w-4" /> New deck</Link>
        </Button>
      }
    >
      <section className="pb-8 pt-6">
        <h1 className="text-3xl sm:text-4xl">My decks</h1>
        <p className="mt-2 text-muted-foreground">A little every day goes a long way.</p>
      </section>
      {decks === null ? (
        <Loading />
      ) : decks.length === 0 ? (
        <div className="rounded-3xl border border-dashed bg-card p-10 text-center shadow-(--shadow-soft)">
          <BookOpen className="mx-auto h-10 w-10 text-primary" />
          <h2 className="mt-4 text-2xl">Start your first deck</h2>
          <p className="mx-auto mt-2 max-w-sm text-muted-foreground">
            Paste your notes or upload slides, and we'll turn them into flashcards for you.
          </p>
          <Button asChild size="lg" className="mt-6 rounded-full">
            <Link to="/new"><Plus className="h-4 w-4" /> New deck</Link>
          </Button>
        </div>
      ) : (
        <>
        <ProgressChart />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((d) => {
            const pct = masteredPct(d);
            return (
              <Link
                key={d.id}
                to="/deck/$id"
                params={{ id: d.id }}
                className="group rounded-3xl border bg-card p-5 shadow-(--shadow-soft) transition hover:-translate-y-0.5 hover:border-primary/40"
              >
                <p className="truncate text-xs font-medium uppercase tracking-wider text-muted-foreground">{d.course || "No course"}</p>
                <h2 className="mt-1 truncate text-xl">{d.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{d.cards.length} cards</p>
                <div className="mt-5 flex items-center gap-3">
                  <Progress value={pct} className="h-2" />
                  <span className="shrink-0 text-sm font-medium text-primary">{pct}% mastered</span>
                </div>
              </Link>
            );
          })}
        </div>
        </>
      )}
    </AppShell>
  );
}
