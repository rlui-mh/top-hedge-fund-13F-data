import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Panel, PanelRow } from "@/components/Panel";
import { QuoteTile, useQuotes } from "@/components/Quote";
import type {
  MacroBrief,
  PolicyItem,
  FedWatch,
  GeoRisk,
  IpoEvent,
  Quote,
} from "@shared/schema";
import {
  fmtPercent,
  fmtRelative,
  fmtDate,
} from "@/lib/format";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ----------------------------------------------------------------------
 * Macro Pulse — TAB 1
 * Layout:
 *  Row 1 (Snapshot):        Equity | Commodities | FX | Rates    -> 4 panels
 *  Row 2 (Brief):           Today's Macro Brief (wide)            + Fed Watch
 *  Row 3 (Policy / Risk):   Policy & Trade Tracker                + Geopolitical Risk
 *  Row 4 (IPO):             IPO Calendar (full width)
 * ---------------------------------------------------------------------- */

export default function MacroPulse() {
  const { data: quotes = [], isLoading } = useQuotes();

  const groups = {
    equity:    quotes.filter((q) => q.group === "equity"),
    commodity: quotes.filter((q) => q.group === "commodity"),
    fx:        quotes.filter((q) => q.group === "fx"),
    rates:     quotes.filter((q) => q.group === "rates"),
  };

  // 10Y/2Y spread, computed from rates feed
  const ten = quotes.find((q) => q.symbol === "US10Y");
  const two = quotes.find((q) => q.symbol === "US2Y");
  const spreadBps = ten && two ? (ten.price - two.price) * 100 : null;

  return (
    <div className="p-3 grid gap-3" style={{ gridTemplateColumns: "1fr" }} data-testid="page-macro">
      <DemoBanner />

      {/* Row 1 — Market snapshot */}
      <div
        className="grid gap-3"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}
      >
        <SnapshotPanel
          title="Equity Indices"
          subtitle="US"
          quotes={groups.equity}
          loading={isLoading}
          testId="panel-equity"
        />
        <SnapshotPanel
          title="Commodities"
          subtitle="Energy · Metals"
          quotes={groups.commodity}
          loading={isLoading}
          testId="panel-commodities"
        />
        <SnapshotPanel
          title="FX"
          subtitle="USD crosses"
          quotes={groups.fx}
          loading={isLoading}
          testId="panel-fx"
        />
        <SnapshotPanel
          title="Rates"
          subtitle="US Treasury"
          quotes={groups.rates}
          loading={isLoading}
          testId="panel-rates"
          footer={
            spreadBps !== null && (
              <PanelRow
                label="10Y – 2Y spread"
                value={`${(spreadBps).toFixed(0)} bps`}
                hint={spreadBps < 0 ? "Inverted" : "Positive"}
                testId="row-yield-curve"
              />
            )
          }
        />
      </div>

      {/* Row 2 — Brief + Fed */}
      <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 2.4fr) minmax(0, 1fr)" }}>
        <MacroBriefPanel />
        <FedWatchPanel />
      </div>

      {/* Row 3 — Policy + Geo */}
      <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)" }}>
        <PolicyPanel />
        <GeoPanel />
      </div>

      {/* Row 4 — IPO calendar */}
      <IpoPanel />
    </div>
  );
}

function DemoBanner() {
  return (
    <div
      className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-card-border bg-card/50 text-[11px] text-muted-foreground"
      data-testid="banner-demo"
    >
      <span className="pill bg-[hsl(var(--warn)/0.15)] text-[hsl(var(--warn))]" data-testid="badge-demo">
        Demo data
      </span>
      <span>
        All prices, brief, filings and fundamentals are seeded/mock. Provider seams are wired
        but no real keys required.
      </span>
    </div>
  );
}

function SnapshotPanel({
  title,
  subtitle,
  quotes,
  loading,
  footer,
  testId,
}: {
  title: string;
  subtitle: string;
  quotes: Quote[];
  loading: boolean;
  footer?: React.ReactNode;
  testId?: string;
}) {
  return (
    <Panel title={title} subtitle={subtitle} testId={testId}>
      {loading ? (
        <div className="px-3 py-4 text-[12px] text-muted-foreground">Loading…</div>
      ) : (
        <div className="divide-row">
          {quotes.map((q) => (
            <QuoteTile key={q.symbol} q={q} />
          ))}
          {footer}
        </div>
      )}
    </Panel>
  );
}

function MacroBriefPanel() {
  const { data: brief, isLoading } = useQuery<MacroBrief>({
    queryKey: ["/api/macro/brief"],
  });
  const [open, setOpen] = useState<number | null>(null);

  return (
    <Panel
      title="Today's Macro Brief"
      subtitle={brief ? `Generated ${fmtRelative(brief.generatedAt)} · ${brief.model}` : ""}
      testId="panel-macro-brief"
      actions={
        <span className="pill bg-primary/10 text-primary">
          <Sparkles size={9} /> AI synthesized
        </span>
      }
    >
      <div className="p-3 space-y-3 max-h-[460px] overflow-y-auto overscroll-contain">
        {isLoading && (
          <div className="text-[12px] text-muted-foreground">Synthesizing…</div>
        )}
        {brief?.sections.map((s, i) => (
          <article key={s.heading} data-testid={`brief-section-${i}`}>
            <h3 className="display text-[13px] font-semibold text-foreground tracking-tight mb-1">
              {s.heading}
            </h3>
            <p className="text-[12.5px] leading-[1.6] text-muted-foreground">
              {s.body}
            </p>
            <button
              type="button"
              className="mt-1.5 text-[11px] text-muted-foreground/80 hover:text-foreground inline-flex items-center gap-1"
              onClick={() => setOpen(open === i ? null : i)}
              data-testid={`button-toggle-citations-${i}`}
            >
              {open === i ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
              {s.citations.length} citations
            </button>
            {open === i && (
              <ul className="mt-1.5 pl-3 border-l border-card-border space-y-1">
                {s.citations.map((c, j) => (
                  <li key={j} className="text-[11px]">
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline inline-flex items-center gap-1"
                      data-testid={`link-citation-${i}-${j}`}
                    >
                      {c.title}
                      <span className="text-muted-foreground/60">· {c.source}</span>
                      <ExternalLink size={9} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </Panel>
  );
}

function FedWatchPanel() {
  const { data } = useQuery<FedWatch>({ queryKey: ["/api/macro/fed"] });
  if (!data) {
    return (
      <Panel title="Fed Watch" subtitle="CME FedWatch">
        <div className="px-3 py-3 text-[12px] text-muted-foreground">Loading…</div>
      </Panel>
    );
  }
  const maxPct = Math.max(...data.probabilities.map((p) => p.pct));

  return (
    <Panel title="Fed Watch" subtitle="CME FedWatch" testId="panel-fed-watch">
      <div className="p-3 space-y-3">
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <Stat label="Current target" value={data.currentRate} testId="stat-fed-current" />
          <Stat label="Next FOMC" value={fmtDate(data.nextMeeting)} testId="stat-fed-next" />
        </div>
        <div className="space-y-1.5">
          {data.probabilities.map((p) => (
            <div key={p.outcome} className="text-[11px]" data-testid={`bar-fed-${p.outcome}`}>
              <div className="flex justify-between mb-0.5">
                <span className="text-muted-foreground">{p.outcome}</span>
                <span className="num font-medium">{p.pct}%</span>
              </div>
              <div className="h-1.5 bg-muted/40 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-primary"
                  style={{ width: `${(p.pct / maxPct) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function Stat({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return (
    <div className="rounded-sm border border-card-border bg-card/50 px-2 py-1.5" data-testid={testId}>
      <div className="text-[9px] uppercase tracking-wider text-muted-foreground/80">{label}</div>
      <div className="num text-[12px] font-medium text-foreground">{value}</div>
    </div>
  );
}

function PolicyPanel() {
  const { data: items = [] } = useQuery<PolicyItem[]>({ queryKey: ["/api/macro/policy"] });
  return (
    <Panel
      title="Policy & Trade Watch"
      subtitle="White House · USTR · Fed"
      testId="panel-policy"
    >
      <ul className="divide-row max-h-[320px] overflow-y-auto overscroll-contain">
        {items.map((p) => (
          <li key={p.id} className="px-3 py-2 row-hover" data-testid={`policy-${p.id}`}>
            <div className="flex items-baseline gap-2 mb-0.5">
              <span
                className={cn(
                  "pill",
                  p.impact === "high"
                    ? "bg-[hsl(var(--neg)/0.18)] text-[hsl(var(--neg))]"
                    : p.impact === "medium"
                      ? "bg-[hsl(var(--warn)/0.16)] text-[hsl(var(--warn))]"
                      : "bg-muted text-muted-foreground",
                )}
              >
                {p.impact} impact
              </span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground/80">
                {p.source}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground/80">
                · {p.category}
              </span>
              <span className="ml-auto text-[10px] text-muted-foreground/70">{fmtRelative(p.date)}</span>
            </div>
            <div className="text-[12.5px] font-medium text-foreground">{p.headline}</div>
            <div className="text-[11.5px] text-muted-foreground leading-snug mt-0.5">
              {p.summary}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function GeoPanel() {
  const { data: regions = [] } = useQuery<GeoRisk[]>({ queryKey: ["/api/macro/geo"] });
  return (
    <Panel
      title="Geopolitical Risk"
      subtitle="30-day delta"
      testId="panel-geo"
      actions={<ShieldAlert size={12} className="text-muted-foreground" />}
    >
      <ul className="divide-row">
        {regions.map((r) => (
          <li key={r.region} className="px-3 py-2 flex items-start gap-2.5" data-testid={`geo-${r.region}`}>
            <RiskDot level={r.level} />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[12.5px] font-medium">{r.region}</span>
                <span className={cn("num text-[11px]", r.delta > 0 ? "delta-neg" : r.delta < 0 ? "delta-pos" : "delta-flat")}>
                  {r.delta > 0 ? "+" : ""}{r.delta}
                </span>
              </div>
              <div className="text-[11px] text-muted-foreground leading-snug">{r.summary}</div>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function RiskDot({ level }: { level: GeoRisk["level"] }) {
  const color =
    level === "extreme" ? "bg-[hsl(var(--neg))]"
    : level === "high"  ? "bg-[hsl(var(--warn))]"
    : level === "elevated" ? "bg-primary"
    : "bg-muted-foreground/60";
  return (
    <div className="flex flex-col items-center mt-0.5 gap-1">
      <span className={cn("inline-block w-2 h-2 rounded-full", color)} />
      <span className="text-[8.5px] uppercase tracking-wider text-muted-foreground/70">{level}</span>
    </div>
  );
}

function IpoPanel() {
  const { data: ipos = [] } = useQuery<IpoEvent[]>({ queryKey: ["/api/macro/ipos"] });
  const upcoming = ipos.filter((i) => i.status === "upcoming");
  const recent = ipos.filter((i) => i.status !== "upcoming");

  return (
    <Panel title="IPO Calendar" subtitle="Next 30 days · recent" testId="panel-ipos">
      <div className="grid gap-3 p-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
        <IpoColumn title="Upcoming" items={upcoming} accent="primary" testId="col-upcoming" />
        <IpoColumn title="Priced / Recent" items={recent} accent="muted" testId="col-recent" />
      </div>
    </Panel>
  );
}

function IpoColumn({
  title,
  items,
  accent,
  testId,
}: {
  title: string;
  items: IpoEvent[];
  accent: "primary" | "muted";
  testId?: string;
}) {
  return (
    <div data-testid={testId}>
      <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground/70 mb-1.5">
        {title} · <span className="num">{items.length}</span>
      </div>
      <ul className="rounded-sm border border-card-border divide-row bg-card/50">
        {items.length === 0 && (
          <li className="px-3 py-3 text-[11px] text-muted-foreground italic">No items</li>
        )}
        {items.map((i) => (
          <li key={i.ticker + i.date} className="px-3 py-2 row-hover" data-testid={`ipo-${i.ticker}`}>
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className={cn("font-medium text-[12.5px]", accent === "primary" ? "text-primary" : "text-foreground")}>
                  {i.ticker}
                </span>
                <span className="text-[12px] text-foreground truncate">{i.name}</span>
              </div>
              <span className="text-[10px] text-muted-foreground/80">{i.exchange}</span>
            </div>
            <div className="flex items-baseline justify-between gap-3 mt-0.5 text-[11px] text-muted-foreground">
              <span>{fmtDate(i.date)}</span>
              <span className="num">{i.priceRange}</span>
              <span className="num">{i.expectedRaise}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Suppress unused import warning
void AlertTriangle;
void fmtPercent;
