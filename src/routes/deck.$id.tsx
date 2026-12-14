import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Brain, Gamepad2, ListChecks, Pencil, Plus, Trash2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MaterialDiagrams } from "@/components/MaterialDiagrams";
import { AppShell, DeckMissing, Loading } from "@/components/AppShell";
import { deleteDeck, masteredPct, newProgress, uid, updateDeck, useDeck, type Card } from "@/lib/decks";
import { isMastered } from "@/lib/srs";

export const Route = createFileRoute("/deck/$id")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Review cards — Studynook" },
      { name: "description", content: "Review, edit and add flashcards before you study." },
      { property: "og:title", content: "Review cards — Studynook" },
      { property: "og:description", content: "Review, edit and add flashcards before you study." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Review,
});

function Review() {
  const { id } = Route.useParams();
  const deck = useDeck(id);
  const navigate = useNavigate();
  const [editing, setEditing] = useState<string | null>(null);

  if (deck === null) return <AppShell><Loading /></AppShell>;
  if (!deck) return <AppShell><DeckMissing /></AppShell>;

  const setCards = (fn: (c: Card[]) => Card[]) => updateDeck(id, (d) => ({ ...d, cards: fn(d.cards) }));
  const addCard = () => {
    const c: Card = { id: uid(), front: "", back: "", topic: "General", progress: newProgress() };
    setCards((cs) => [...cs, c]);
    setEditing(c.id);
  };

  return (
    <AppShell right={<Button asChild variant="ghost"><Link to="/decks">My decks</Link></Button>}>
      <section className="space-y-5 pb-6 pt-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{deck.course || "No course"}</p>
          <h1 className="text-3xl sm:text-4xl">{deck.name}</h1>
          <p className="mt-2 text-muted-foreground">{deck.cards.length} cards · {masteredPct(deck)}% mastered</p>
        </div>
        <div className="grid gap-3 sm:flex">
          <Button asChild size="lg" className="rounded-full" disabled={deck.cards.length === 0}>
            <Link to="/study/$id" params={{ id }}><Brain className="h-5 w-5" /> Study</Link>
          </Button>
          <Button asChild size="lg" variant="secondary" className="rounded-full">
            <Link to="/quiz/$id" params={{ id }}><ListChecks className="h-5 w-5" /> Take a quiz</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link to="/game/$id" params={{ id }}><Gamepad2 className="h-5 w-5" /> Play a game</Link>
          </Button>
        </div>
      </section>

      <Tabs defaultValue={deck.diagrams?.length ? "diagrams" : "cards"}>
        <TabsList className="mb-5">
          <TabsTrigger value="cards">Cards · {deck.cards.length}</TabsTrigger>
          {Boolean(deck.diagrams?.length) && <TabsTrigger value="diagrams">Diagrams · {deck.diagrams?.length}</TabsTrigger>}
        </TabsList>
        {Boolean(deck.diagrams?.length) && <TabsContent value="diagrams"><MaterialDiagrams diagrams={deck.diagrams ?? []} /></TabsContent>}
        <TabsContent value="cards">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl">Cards</h2>
        <Button variant="outline" size="sm" className="rounded-full" onClick={addCard}><Plus className="h-4 w-4" /> Add card</Button>
      </div>
      <ul className="space-y-3">
        {deck.cards.map((c, i) =>
          editing === c.id ? (
            <CardEditor key={c.id} card={c} onDone={(next) => { setCards((cs) => cs.map((x) => (x.id === c.id ? next : x))); setEditing(null); }} />
          ) : (
            <li key={c.id} className="rounded-2xl border bg-card p-4 shadow-(--shadow-soft)">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">#{i + 1}</span>
                  <Badge variant="secondary" className="font-normal">{c.topic}</Badge>
                  {isMastered(c.progress) && <Badge className="bg-success font-normal text-success-foreground">Mastered</Badge>}
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button size="icon" variant="ghost" aria-label="Edit card" onClick={() => setEditing(c.id)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Delete card" onClick={() => setCards((cs) => cs.filter((x) => x.id !== c.id))}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <p className="font-medium">{c.front || <span className="text-muted-foreground">Empty front</span>}</p>
                <p className="text-muted-foreground">{c.back}</p>
              </div>
            </li>
          ),
        )}
      </ul>
      {deck.cards.length === 0 && <p className="py-10 text-center text-muted-foreground">No cards yet. Add one to get started.</p>}
        </TabsContent>
      </Tabs>

      <div className="mt-12 text-center">
        <Button variant="ghost" className="text-destructive" onClick={() => { if (confirm("Delete this deck and all its progress?")) { deleteDeck(id); navigate({ to: "/decks" }); } }}>
          <Trash2 className="h-4 w-4" /> Delete deck
        </Button>
      </div>
    </AppShell>
  );
}

function CardEditor({ card, onDone }: { card: Card; onDone: (c: Card) => void }) {
  const [front, setFront] = useState(card.front);
  const [back, setBack] = useState(card.back);
  const [topic, setTopic] = useState(card.topic);
  return (
    <li className="space-y-3 rounded-2xl border-2 border-primary/40 bg-card p-4">
      <Input aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic" />
      <Textarea aria-label="Front" value={front} onChange={(e) => setFront(e.target.value)} placeholder="Front (question or term)" rows={2} autoFocus />
      <Textarea aria-label="Back" value={back} onChange={(e) => setBack(e.target.value)} placeholder="Back (answer or definition)" rows={3} />
      <Button size="sm" className="rounded-full" onClick={() => onDone({ ...card, front: front.trim(), back: back.trim(), topic: topic.trim() || "General" })}>
        <Check className="h-4 w-4" /> Save card
      </Button>
    </li>
  );
}
