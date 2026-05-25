import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Panel } from "@/components/Panel";
import type {
  AiNewsBriefItem,
  SemiCompanyCard,
  ChokePoint,
  ModelLab,
} from "@shared/schema";
import { fmtPercent, deltaClass, deltaArrow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, AlertOctagon, Lock } from "lucide-react";

/* ----------------------------------------------------------------------
 * Tab 2 — AI & Semiconductor Intel
 * ---------------------------------------------------------------------- */

interface StackLayer {
  layer: string;
  margin: string;
  concentration: string;
  compressionRisk: string;
  note: string;
}

export default function AiSemis() {
  return (
    <div className="p-3 grid gap-3" data-testid="page-ai">
      <StackOverview />
      <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 1.6fr) minmax(0, 1fr)" }}>
        <NewsBrief />
        <ModelLabsPanel />
      </div>
      <SemiTracker />
      <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)" }}>
        <ChokePoints />
        <ValueCapturePanel />
      </div>
      <RegulatoryMonitor />
    </div>
  );
}

/* ---------- Persistent stack overview ---------- */
function StackOverview() {
  const { data: stack = [] } = useQuery<StackLayer[]>({ queryKey: ["/api/ai/stack"] });

  return (
    <Panel
      title="AI Stack — Value Concentration"
      subtitle="Static value-chain diagram · Phase-2: interactive"
      testId="panel-stack"
      actions={<span className="pill bg-muted text-muted-foreground">Phase 2 interactive →</span>}
    >
      <div className="p-3">
        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))" }}>
          {stack.map((layer, i) => (
            <div
              key={layer.layer}
              className="relative rounded-md border border-card-border bg-card/40 p-2.5 flex flex-col gap-1"
              data-testid={`stack-${layer.layer}`}
            >
              <div className="flex items-baseline justify-between">
                <span className="display text-[12px] font-semibold text-foreground">{layer.layer}</span>
                <span className="text-[9px] text-muted-foreground/60">L{i + 1}</span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                <div>
                  <div className="text-muted-foreground/70">Margin</div>
                  <div className="num text-foreground">{layer.margin}</div>
                </div>
                <div>
                  <div className="text-muted-foreground/70">Concentration</div>
                  <div className="text-foreground">{layer.concentration}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[10px]">
                <span className="text-muted-foreground/70">Compression risk</span>
                <RiskPill level={layer.compressionRisk as "low" | "medium" | "high"} />
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">{layer.note}</p>
              {i < stack.length - 1 && (
                <div
                  className="hidden xl:block absolute right-[-9px] top-1/2 -translate-y-1/2 w-3 h-px bg-card-border"
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function RiskPill({ level }: { level: "low" | "medium" | "high" }) {
  const style =
    level === "high" ? "bg-[hsl(var(--neg)/0.18)] text-[hsl(var(--neg))]"
    : level === "medium" ? "bg-[hsl(var(--warn)/0.16)] text-[hsl(var(--warn))]"
    : "bg-[hsl(var(--pos)/0.18)] text-[hsl(var(--pos))]";
  return <span className={cn("pill", style)}>{level}</span>;
}

/* ---------- AI news brief ---------- */
function NewsBrief() {
  const { data: items = [] } = useQuery<AiNewsBriefItem[]>({ queryKey: ["/api/ai/news"] });
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Panel
      title="Daily AI News Brief"
      subtitle="Synthesized · with citations"
      testId="panel-ai-news"
    >
      <ul className="divide-row max-h-[420px] overflow-y-auto overscroll-contain">
        {items.map((it, i) => (
          <li key={i} className="px-3 py-2.5" data-testid={`ai-news-${i}`}>
            <div className="text-[12.5px] font-medium text-foreground">{it.headline}</div>
            <div className="text-[11.5px] text-muted-foreground leading-snug mt-0.5">{it.summary}</div>
            <button
              type="button"
              className="mt-1 text-[10.5px] text-muted-foreground/80 inline-flex items-center gap-1"
              onClick={() => setOpen(open === i ? null : i)}
              data-testid={`button-toggle-ai-news-${i}`}
            >
              {open === i ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
              {it.citations.length} citations
            </button>
            {open === i && (
              <div className="mt-1 pl-2 border-l border-card-border space-y-0.5">
                {it.citations.map((c, j) => (
                  <a
                    key={j}
                    href={c.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-[11px] text-primary hover:underline"
                  >
                    {c.source}
                  </a>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ---------- Model labs ---------- */
function ModelLabsPanel() {
  const { data: labs = [] } = useQuery<ModelLab[]>({ queryKey: ["/api/ai/labs"] });
  return (
    <Panel title="Model Lab Watch" subtitle="Frontier labs" testId="panel-model-labs">
      <ul className="divide-row">
        {labs.map((l) => (
          <li key={l.name} className="px-3 py-2" data-testid={`lab-${l.name}`}>
            <div className="flex items-baseline justify-between">
              <span className="font-medium text-[12.5px]">{l.name}</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground/80">
                {l.releaseCadence}
              </span>
            </div>
            <div className="num text-[11.5px] text-primary">{l.flagship}</div>
            <div className="text-[11px] text-muted-foreground leading-snug">{l.recent}</div>
            <div className="text-[10.5px] text-muted-foreground/70 italic mt-0.5">Focus: {l.focus}</div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ---------- Semi tracker ---------- */
function SemiTracker() {
  const { data: semis = [] } = useQuery<SemiCompanyCard[]>({ queryKey: ["/api/ai/semis"] });
  return (
    <Panel
      title="Semiconductor Tracker"
      subtitle="Earnings · consensus · milestones · export exposure"
      testId="panel-semi-tracker"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-[12px]">
          <thead className="text-[10px] uppercase tracking-wider text-muted-foreground/80">
            <tr className="border-b border-card-border">
              <th className="text-left px-3 py-2">Ticker</th>
              <th className="text-right px-3 py-2 num">Price</th>
              <th className="text-right px-3 py-2 num">Chg</th>
              <th className="text-right px-3 py-2 num">Mkt Cap</th>
              <th className="text-left px-3 py-2">Consensus</th>
              <th className="text-left px-3 py-2">Recent earnings</th>
              <th className="text-left px-3 py-2">Milestone</th>
              <th className="text-left px-3 py-2">Export exposure</th>
            </tr>
          </thead>
          <tbody>
            {semis.map((s) => (
              <tr key={s.ticker} className="border-b border-card-border row-hover" data-testid={`semi-${s.ticker}`}>
                <td className="px-3 py-2">
                  <div className="font-medium text-foreground">{s.ticker}</div>
                  <div className="text-[10px] text-muted-foreground">{s.name}</div>
                </td>
                <td className="text-right num px-3 py-2">{s.price.toLocaleString()}</td>
                <td className={cn("text-right num px-3 py-2", deltaClass(s.changePct))}>
                  {deltaArrow(s.changePct)} {fmtPercent(s.changePct)}
                </td>
                <td className="text-right num px-3 py-2">{s.marketCap}</td>
                <td className="px-3 py-2">
                  <span className={cn(
                    "pill mr-1",
                    s.consensus.rating === "Buy" ? "bg-[hsl(var(--pos)/0.18)] text-[hsl(var(--pos))]"
                    : s.consensus.rating === "Sell" ? "bg-[hsl(var(--neg)/0.18)] text-[hsl(var(--neg))]"
                    : "bg-muted text-muted-foreground",
                  )}>{s.consensus.rating}</span>
                  <span className="num text-[11px] text-muted-foreground">PT {s.consensus.pt.toLocaleString()}</span>
                </td>
                <td className="px-3 py-2 text-muted-foreground">{s.earningsNote}</td>
                <td className="px-3 py-2 text-muted-foreground">{s.milestone}</td>
                <td className="px-3 py-2">
                  <RiskPill level={s.exportExposure} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ---------- Choke points ---------- */
function ChokePoints() {
  const { data: cps = [] } = useQuery<ChokePoint[]>({ queryKey: ["/api/ai/chokepoints"] });
  return (
    <Panel
      title="Choke Point Map"
      subtitle="Lithography · HBM · packaging · CoWoS"
      testId="panel-chokepoints"
      actions={<AlertOctagon size={12} className="text-muted-foreground" />}
    >
      <ul className="divide-row">
        {cps.map((c) => (
          <li key={c.area} className="px-3 py-2" data-testid={`choke-${c.area}`}>
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className="font-medium text-[12.5px]">{c.area}</span>
              <span className={cn(
                "pill",
                c.risk === "extreme" ? "bg-[hsl(var(--neg)/0.22)] text-[hsl(var(--neg))]"
                : c.risk === "high" ? "bg-[hsl(var(--warn)/0.18)] text-[hsl(var(--warn))]"
                : "bg-muted text-muted-foreground",
              )}>{c.risk} risk</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-sm bg-muted/40 overflow-hidden">
                <div className="h-full bg-primary" style={{ width: `${c.share}%` }} />
              </div>
              <span className="num text-[11px] text-foreground w-12 text-right">{c.share}%</span>
            </div>
            <div className="text-[11px] text-muted-foreground mt-1">
              <span className="text-foreground">{c.controllingPlayer}</span> · {c.note}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ---------- Value capture / bottleneck scorecard ---------- */
function ValueCapturePanel() {
  const scores = [
    { label: "Lithography (ASML)",      score: 98, note: "Single supplier; pure monopoly rent" },
    { label: "Leading-edge logic (TSMC)",score: 92, note: "Effective monopoly at ≤3nm" },
    { label: "HBM (SK hynix)",            score: 78, note: "Samsung qualification lag" },
    { label: "Adv. packaging (CoWoS)",    score: 84, note: "Demand exceeds capacity ramp" },
    { label: "GPUs (NVDA)",                score: 89, note: "Hyperscaler ASIC threat building" },
    { label: "Cloud infra (AWS/MS/GCP)",   score: 64, note: "Margin pressure from AI capex" },
    { label: "Frontier models",            score: 32, note: "Negative unit econ; cost falling 5-10x/yr" },
    { label: "Applications (vertical SaaS)",score: 48,note: "Distribution + workflow lock-in matters" },
  ];
  return (
    <Panel
      title="Value Capture Scorecard"
      subtitle="Bottleneck score 0-100"
      testId="panel-value-capture"
    >
      <ul className="divide-row">
        {scores.map((s) => (
          <li key={s.label} className="px-3 py-2 text-[11.5px]" data-testid={`vc-${s.label}`}>
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className="font-medium">{s.label}</span>
              <span className="num text-foreground">{s.score}</span>
            </div>
            <div className="h-1.5 rounded-sm bg-muted/40 overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${s.score}%`,
                  background: s.score >= 80 ? "hsl(var(--primary))"
                    : s.score >= 50 ? "hsl(var(--warn))"
                    : "hsl(var(--neg))",
                }}
              />
            </div>
            <div className="text-muted-foreground/80 mt-0.5">{s.note}</div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function RegulatoryMonitor() {
  const items = [
    { source: "BIS",   date: "Last week",  body: "Expanded HBM control regime; allied-jurisdiction carve-outs maintained." },
    { source: "USTR",  date: "Last month", body: "Section 301 review opened on advanced-packaging substrates." },
    { source: "EU",    date: "Last month", body: "AI Act Phase-2 guidance for general-purpose model providers." },
    { source: "China MIIT", date: "2 weeks ago", body: "Subsidy framework for domestic HBM ramp announced." },
    { source: "FTC",   date: "Ongoing",    body: "Cloud-services competition study — RFI issued." },
  ];
  return (
    <Panel title="Regulatory & Policy Monitor" subtitle="Semiconductor + AI" testId="panel-regulatory">
      <ul className="divide-row">
        {items.map((it, i) => (
          <li key={i} className="px-3 py-2 flex items-start gap-2.5" data-testid={`reg-${i}`}>
            <Lock size={12} className="mt-0.5 text-muted-foreground/70" />
            <div className="flex-1">
              <div className="flex items-baseline justify-between">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground/80">{it.source}</span>
                <span className="text-[10px] text-muted-foreground/70">{it.date}</span>
              </div>
              <div className="text-[12px] text-foreground leading-snug">{it.body}</div>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
