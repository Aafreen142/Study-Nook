import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { masteryPct, useHistory } from "@/lib/history";

const config = {
  studied: { label: "Cards studied", color: "var(--warm)" },
  mastery: { label: "Mastery %", color: "var(--primary)" },
} satisfies ChartConfig;

export function ProgressChart() {
  const history = useHistory();
  if (!history) return null;
  const data = history.slice(-30).map((d) => ({
    label: new Date(`${d.day}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    studied: d.studied,
    mastery: masteryPct(d),
  }));
  const totalStudied = history.reduce((n, d) => n + d.studied, 0);
  return (
    <section className="mb-8 rounded-3xl border bg-card p-5 shadow-(--shadow-soft)" aria-label="Your progress">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h2 className="text-xl">Your progress</h2>
          <p className="text-sm text-muted-foreground">Cards studied each day and how your mastery grows.</p>
        </div>
        <p className="shrink-0 text-right text-sm"><span className="font-serif text-2xl text-primary">{totalStudied}</span><br /><span className="text-muted-foreground">cards studied</span></p>
      </div>
      {data.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Study a deck and your progress will start showing here.</p>
      ) : (
        <ChartContainer config={config} className="mt-4 h-56 w-full">
          <ComposedChart data={data} margin={{ left: -16, right: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} />
            <YAxis yAxisId="n" allowDecimals={false} tickLine={false} axisLine={false} />
            <YAxis yAxisId="pct" orientation="right" domain={[0, 100]} unit="%" tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar yAxisId="n" dataKey="studied" fill="var(--color-studied)" radius={6} maxBarSize={36} isAnimationActive={false} />
            <Line yAxisId="pct" dataKey="mastery" stroke="var(--color-mastery)" strokeWidth={2.5} dot={{ r: 3 }} type="monotone" isAnimationActive={false} />
          </ComposedChart>
        </ChartContainer>
      )}
    </section>
  );
}
