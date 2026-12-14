import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { FileText, ImageIcon, Loader2, Sparkles, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AppShell } from "@/components/AppShell";
import { generateCards } from "@/lib/flashcards.functions";
import { ACCEPT, extractFile, materialText } from "@/lib/extract";
import { newProgress, saveDeck, uid } from "@/lib/decks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/new")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "New deck — Studynook" },
      { name: "description", content: "Create a flashcard deck from your notes, PDFs, Word docs or slides." },
      { property: "og:title", content: "New deck — Studynook" },
      { property: "og:description", content: "Create a flashcard deck from your notes, PDFs, Word docs or slides." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewDeck,
});

type Material = { id: string; name: string; text: string; images: string[] };
type Style = "terms" | "concepts" | "mix";
const STYLES: { value: Style; label: string; hint: string }[] = [
  { value: "terms", label: "Terms & definitions", hint: "Key words and what they mean" },
  { value: "concepts", label: "Concept questions", hint: "Why and how questions" },
  { value: "mix", label: "A mix", hint: "A bit of both" },
];

function NewDeck() {
  const navigate = useNavigate();
  const gen = useServerFn(generateCards);
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [pasted, setPasted] = useState("");
  const [materials, setMaterials] = useState<Material[]>([]);
  const [reading, setReading] = useState(false);
  const [readingStatus, setReadingStatus] = useState("");
  const [count, setCount] = useState<10 | 25 | 50>(25);
  const [style, setStyle] = useState<Style>("mix");

  async function onFiles(files: FileList | null) {
    if (!files?.length || reading || m.isPending) return;
    setReading(true);
    const selected = Array.from(files);
    try {
      for (const [i, f] of selected.entries()) {
        const label = `${i + 1} of ${selected.length} · ${f.name}`;
        setReadingStatus(`Reading ${label}`);
        try {
          const r = await extractFile(f, (percent) => setReadingStatus(`Reading ${label} · ${percent}%`));
          if (!r.text.trim() && r.images.length === 0) toast.error(`No readable text found in ${f.name}. Try a clearer slide image or paste its text.`);
          else setMaterials((ms) => [...ms, { id: uid(), name: f.name, ...r }]);
        } catch {
          toast.error(`Couldn't read ${f.name}. Try uploading it again or paste its text.`);
        }
      }
    } finally {
      setReading(false);
      setReadingStatus("");
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const text = [pasted, materialText(materials)].filter((t) => t.trim()).join("\n\n---\n\n");
  const images = materials.flatMap((m) => m.images);
  const hasMaterial = text.trim().length > 0 || images.length > 0;

  const m = useMutation({
    mutationFn: () => gen({ data: { text: text.slice(0, 200_000), images: images.slice(0, 20), count, style, course } }),
    onSuccess: (r) => {
      if (r.error || r.cards.length === 0) {
        toast.error(r.error ?? "We couldn't make cards from these materials. Try adding more notes.");
        return;
      }
      const id = uid();
      saveDeck({
        id,
        name: name.trim(),
        course: course.trim(),
        sourceText: text.slice(0, 60_000),
        diagrams: r.diagrams,
        createdAt: Date.now(),
        sessions: 0,
        cards: r.cards.map((c) => ({ ...c, id: uid(), progress: newProgress() })),
      });
      toast.success(`${r.cards.length} flashcards ready to review`);
      navigate({ to: "/deck/$id", params: { id } });
    },
    onError: () => toast.error("Something went wrong. Your materials are still here, so try again."),
  });

  const canSubmit = name.trim() && hasMaterial && !m.isPending && !reading;

  return (
    <AppShell right={<Button asChild variant="ghost"><Link to="/decks">Cancel</Link></Button>}>
      <form
        className="mx-auto max-w-2xl space-y-8 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (canSubmit) m.mutate();
        }}
      >
        <div>
          <h1 className="text-3xl">Create a deck</h1>
          <p className="mt-2 text-muted-foreground">Cards are made only from what you add here. Once they’re ready, study them or play an arcade game.</p>
        </div>

        <section className="grid gap-4 rounded-3xl border bg-card p-5 shadow-(--shadow-soft) sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="name">Deck name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Cell biology — week 3" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="course">Course name</Label>
            <Input id="course" value={course} onChange={(e) => setCourse(e.target.value)} placeholder="BIO 101" />
          </div>
        </section>

        <section className="space-y-4 rounded-3xl border bg-card p-5 shadow-(--shadow-soft)">
          <h2 className="text-xl">Your materials</h2>
          <div className="space-y-2">
            <Label htmlFor="notes">Paste text</Label>
            <Textarea id="notes" value={pasted} onChange={(e) => setPasted(e.target.value)} rows={7} placeholder="Paste lecture notes, readings or a study guide…" />
          </div>
          <input ref={fileRef} type="file" multiple accept={ACCEPT} aria-label="Upload course materials" disabled={reading || m.isPending} className="hidden" onChange={(e) => onFiles(e.target.files)} />
          <Button
            variant="ghost"
            type="button"
            disabled={reading || m.isPending}
            onClick={() => fileRef.current?.click()}
            className="h-auto w-full flex-col gap-1 whitespace-normal rounded-2xl border-2 border-dashed bg-muted/50 px-4 py-6 text-center transition hover:border-primary/50"
          >
            {reading ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : <Upload className="h-6 w-6 text-primary" />}
            <span className="font-medium">{reading ? "Reading your files…" : "Upload files"}</span>
            <span className="text-sm text-muted-foreground">PDF, Word (.docx), .txt or slide images</span>
          </Button>
          {reading && <p role="status" className="break-all text-sm text-muted-foreground">{readingStatus}</p>}
          {materials.length > 0 && (
            <ul className="space-y-2">
              {materials.map((mat) => (
                <li key={mat.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 rounded-xl bg-muted px-3 py-2 text-sm">
                  {/\.(png|jpe?g|webp)$/i.test(mat.name) ? <ImageIcon className="mt-2 h-4 w-4 text-primary" /> : <FileText className="mt-2 h-4 w-4 text-primary" />}
                  <div className="min-w-0">
                  <span className="truncate">{mat.name}</span>
                  <details className="mt-1">
                    <summary className="cursor-pointer text-muted-foreground">Extracted text · {mat.text.trim().length.toLocaleString()} characters</summary>
                    <Textarea aria-label={`Extracted text from ${mat.name}`} value={mat.text} disabled={m.isPending} rows={5} className="mt-2 bg-background" onChange={(e) => setMaterials((ms) => ms.map((x) => x.id === mat.id ? { ...x, text: e.target.value } : x))} />
                  </details>
                  </div>
                  <Button type="button" variant="ghost" size="icon" disabled={m.isPending} aria-label={`Remove ${mat.name}`} onClick={() => setMaterials((ms) => ms.filter((x) => x.id !== mat.id))}>
                    <X className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-5 rounded-3xl border bg-card p-5 shadow-(--shadow-soft)">
          <div className="space-y-2">
            <Label>How many cards?</Label>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Card count">
              {([10, 25, 50] as const).map((n) => (
                <button key={n} type="button" role="radio" aria-checked={count === n} onClick={() => setCount(n)}
                  className={cn("rounded-xl border py-3 font-medium transition", count === n ? "border-primary bg-secondary text-secondary-foreground" : "hover:bg-muted")}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>Card style</Label>
            <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Card style">
              {STYLES.map((s) => (
                <button key={s.value} type="button" role="radio" aria-checked={style === s.value} onClick={() => setStyle(s.value)}
                  className={cn("rounded-xl border p-3 text-left transition", style === s.value ? "border-primary bg-secondary text-secondary-foreground" : "hover:bg-muted")}>
                  <span className="block font-medium">{s.label}</span>
                  <span className="block text-xs text-muted-foreground">{s.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <Button type="submit" size="lg" className="h-14 w-full rounded-full text-base" disabled={!canSubmit}>
          {m.isPending ? <><Loader2 className="h-5 w-5 animate-spin" /> Making cards & diagrams…</> : <><Sparkles className="h-5 w-5" /> Generate flashcards</>}
        </Button>
        {!hasMaterial && <p className="-mt-4 text-center text-sm text-muted-foreground">Add a deck name and some materials to begin.</p>}
      </form>
    </AppShell>
  );
}
