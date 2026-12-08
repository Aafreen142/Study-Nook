import { useState } from "react";
import { ArrowDown, BookOpen, GitBranch } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MaterialDiagram } from "@/lib/diagrams";

export function MaterialDiagrams({ diagrams }: { diagrams: MaterialDiagram[] }) {
  const [showSources, setShowSources] = useState(false);
  return (
    <section aria-label="Material diagrams" className="space-y-6 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl"><GitBranch className="h-5 w-5 text-primary" /> Diagrams</h2>
        <Button variant="outline" size="sm" aria-pressed={showSources} onClick={() => setShowSources((show) => !show)}>
          <BookOpen className="h-4 w-4" /> {showSources ? "Hide sources" : "Show sources"}
        </Button>
      </div>
      <div className="grid items-start gap-8 md:grid-cols-2">
        {diagrams.map((diagram, index) => (
          <figure key={index} className="min-w-0">
            <figcaption className="mb-4 break-words font-serif text-xl">{diagram.title}</figcaption>
            <ol className="space-y-0">
              {diagram.steps.map((step, stepIndex) => (
                <li key={stepIndex} className="min-w-0">
                  <div className="rounded-lg border border-primary/25 bg-secondary p-4 text-secondary-foreground">
                    <p className="break-words font-semibold">{step.label}</p>
                    <p className="mt-1 break-words text-sm">{step.detail}</p>
                    {showSources && <blockquote className="mt-3 break-words border-l-2 border-primary/40 pl-3 text-xs text-muted-foreground">“{step.evidence}”</blockquote>}
                  </div>
                  {stepIndex < diagram.steps.length - 1 && (
                    <div className="flex min-h-14 items-center justify-center gap-2 py-2 text-primary">
                      <ArrowDown aria-hidden="true" className="h-6 w-6 shrink-0" />
                      <span className="max-w-64 break-words text-center text-xs font-medium">{step.connection}</span>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </figure>
        ))}
      </div>
    </section>
  );
}