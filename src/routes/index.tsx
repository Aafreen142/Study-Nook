import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/AppShell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Studynook — your calm study space" },
      { name: "description", content: "Welcome to Studynook. Turn your own lecture notes and slides into flashcards, study at your pace, and watch your progress grow. No account needed." },
      { property: "og:title", content: "Studynook — your calm study space" },
      { property: "og:description", content: "Turn your own lecture notes and slides into flashcards. A little practice, a little progress, every day. No account needed." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-5">
        <Logo />
      </header>
      <main>
        <section className="relative isolate flex min-h-[530px] items-center overflow-hidden sm:min-h-[620px]">
          <img src="/study-welcome.png" alt="A sunlit study desk with lecture notes, handwritten flashcards and a green plant" className="absolute inset-0 -z-20 h-full w-full object-cover object-right" fetchPriority="high" />
          <div className="absolute inset-0 -z-10 bg-background/85 sm:right-auto sm:w-1/2 sm:bg-background/90" />
          <div className="mx-auto w-full max-w-5xl px-5 py-16">
            <div className="max-w-md space-y-6">
              <p className="flex items-center gap-2 text-sm font-medium text-primary"><Sparkles className="h-4 w-4" /> Your calm study space</p>
              <h1 className="text-3xl leading-snug sm:text-4xl">📚 Welcome to your little corner of productivity!</h1>
              <p className="max-w-md leading-relaxed">A space designed to make studying feel a little less overwhelming and a lot more enjoyable. Whether you’re preparing for exams, organizing your notes, or simply trying to stay on track, this is your place to focus, learn, and grow at your own pace.</p>
              <p className="max-w-md leading-relaxed text-muted-foreground">Settle in, find your focus, and make every study session count. Your journey starts here! ✨</p>
              <p className="max-w-sm leading-relaxed text-muted-foreground">Welcome to Studynook. Turn your lecture notes and slides into flashcards, practise what matters, and watch your progress grow.</p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button asChild size="lg" className="rounded-full"><Link to="/new">Create a deck <ArrowRight /></Link></Button>
                <Button asChild size="lg" variant="outline" className="rounded-full bg-background"><Link to="/decks">My decks</Link></Button>
              </div>
              <p className="text-sm text-muted-foreground">No account needed. Your decks stay in this browser.</p>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
          <h2 className="text-3xl">Make room for<br className="hidden sm:block" /> a little progress.</h2>
        </section>
      </main>
      <footer className="mx-auto max-w-5xl border-t px-5 py-6 text-sm text-muted-foreground">Studynook · A little every day goes a long way.</footer>
    </div>
  );
}