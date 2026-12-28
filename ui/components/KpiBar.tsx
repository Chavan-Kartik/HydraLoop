"use client";

import { useEffect, useState } from "react";
import { TrendingDown, Layers, RotateCcw, Target } from "lucide-react";
import { getKpis, Kpis, latestRunId } from "@/lib/api";
import detectorTest from "@/public/seed/detector_test.json";
import { Figure, ARROW } from "./ui";

type Cell = {
  label: string;
  icon: typeof Target;
  render: (k: Kpis | null) => React.ReactNode;
  accent: string;
};

const pctFmt = (n: number) => `${Math.round(n)}%`;
const pct2 = (n: number) => `${(n * 100).toFixed(2)}%`;

const CELLS: Cell[] = [
  {
    label: "Escape rate",
    icon: TrendingDown,
    accent: "text-red",
    render: (k) =>
      k?.escape_rate_end !== undefined ? (
        <span className="flex items-baseline gap-1.5">
          <span className="text-ink-ghost">
            <Figure value={(k.escape_rate_start ?? 0) * 100} format={pctFmt} />
          </span>
          <span className="text-ink-ghost">{ARROW}</span>
          <span className="text-red">
            <Figure value={(k.escape_rate_end ?? 0) * 100} format={pctFmt} />
          </span>
        </span>
      ) : (
        "-"
      ),
  },
  {
    label: "Attacker ROI",
    icon: TrendingDown,
    accent: "text-accent-700",
    render: (k) =>
      k?.attacker_roi_start !== undefined ? (
        <span className="flex items-baseline gap-1.5">
          <span className="text-ink-ghost">
            <Figure value={k.attacker_roi_start ?? 0} format={(n) => `${n.toFixed(1)}x`} />
          </span>
          <span className="text-ink-ghost">{ARROW}</span>
          <span className="text-accent-700">
            <Figure value={k.attacker_roi_end ?? 0} format={(n) => `${n.toFixed(1)}x`} />
          </span>
        </span>
      ) : (
        <span className="text-accent-700">collapses</span>
      ),
  },
  {
    label: "Best recall, this run",
    icon: Target,
    accent: "text-accent-500",
    render: (k) =>
      k?.best_archive_recall !== undefined ? (
        <span className="text-accent-500">
          <Figure value={(k.best_archive_recall ?? 0) * 100} format={pctFmt} />
        </span>
      ) : (
        "-"
      ),
  },
  {
    label: "Rollbacks blocked",
    icon: RotateCcw,
    accent: "text-ink",
    render: (k) => <Figure value={k?.rollbacks ?? 0} />,
  },
  {
    label: "Generations",
    icon: Layers,
    accent: "text-ink",
    render: (k) => <Figure value={k?.generations ?? 0} />,
  },
];

export function KpiBar() {
  const [kpis, setKpis] = useState<Kpis | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { runId } = await latestRunId();
        const { data } = await getKpis(runId ?? "seed");
        setKpis(data);
      } catch {
        setKpis(null);
      }
    })();
  }, []);

  const { model, fixed_rules: rules, test_fraud: frauds, test_transactions: tested } = detectorTest;

  return (
    <div className="border-b border-line bg-surface/50 px-4 py-3 lg:px-6">
      <div className="mx-auto w-full max-w-[1600px] space-y-3">
        <section>
          <BarHeading
            title="Co-evolution scoreboard"
            note={`one small attack-and-defend run${kpis ? `, ${kpis.generations} generations` : ""}, synthetic data`}
          />
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
            {CELLS.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.label}
                  className="flex min-w-0 items-center gap-2.5 rounded border border-line bg-surface/70 px-2.5 py-2"
                >
                  <span
                    className={`hidden h-8 w-8 shrink-0 place-items-center rounded bg-subtle sm:grid ${c.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">
                      {c.label}
                    </span>
                    <span className="font-mono text-sm font-bold tabular-nums text-ink">
                      {c.render(kpis)}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-ink-faint">
            <span className="font-semibold text-ink-soft">Best recall, this run:</span> each
            generation the model is retrained, then checked against every attack the run has stored
            so far. This is the share caught by the best retrained model.
          </p>
        </section>

        {/* A different experiment from the loop above, so it gets its own heading.
            The figures come from a results file, see scripts/seed_ui.py. */}
        <section className="border-t border-line pt-3">
          <BarHeading title="Detector test" note="separate, larger test, synthetic data" />
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-6">
            <div className="flex shrink-0 gap-6">
              <TestFigure label="Trained model" value={pct2(model.recall)} strong />
              <TestFigure label="Fixed rules" value={pct2(rules.recall)} />
            </div>
            <p className="text-xs text-ink-faint">
              <span className="font-semibold text-ink-soft">Recall at a 1% false-positive rate:</span>{" "}
              the share of fraud caught when about 1 in 100 genuine payments is wrongly flagged. The
              model caught {model.caught} of {frauds} frauds among {tested.toLocaleString("en-US")}{" "}
              later payments it was not trained on. The fixed rules caught {rules.caught}.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function BarHeading({ title, note }: { title: string; note: string }) {
  return (
    <div className="mb-1.5 flex flex-wrap items-baseline gap-x-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-accent-700">
        {title}
      </span>
      <span className="text-xs text-ink-faint">{note}</span>
    </div>
  );
}

function TestFigure({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <span className="flex flex-col">
      <span className="text-[10px] font-medium uppercase tracking-wide text-ink-faint">{label}</span>
      <span
        className={`font-mono text-lg font-bold tabular-nums ${strong ? "text-accent-700" : "text-ink-soft"}`}
      >
        {value}
      </span>
    </span>
  );
}
