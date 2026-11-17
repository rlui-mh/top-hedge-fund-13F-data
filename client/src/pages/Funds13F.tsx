import { useState, useMemo } from "react";
import { getReport, hasReport, reportHref } from "@/lib/reports";
import { useQuery } from "@tanstack/react-query";
import { Panel } from "@/components/Panel";
import type { Fund, Filing } from "@shared/schema";
import { fmtMoney, fmtPercent, fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { computeMovers, moverLabel, MOVER_THRESHOLD_PCT, type Mover } from "@shared/movers";
import { Info, Layers, ChevronRight, ChevronDown, AlertCircle } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RTooltip,
} from "recharts";

/* ----------------------------------------------------------------------
 * Tab 3 — 13F Institutional Tracker
 *
 * Layout:
 *   Left rail: fund directory + overview
 *   Right:     per-fund detail (positions table, QoQ diff, sector pie,
 *              automation flow panel, conviction moves)
 *
 * Cross-fund overlap analysis is intentionally surfaced as a Phase 2
 * placeholder (per spec).
 * ---------------------------------------------------------------------- */

interface FundOverview {
  fund: Fund;
  period?: string;
  filedAt?: string;
  totalValue?: number;
  numPositions?: number;
  topPositions?: string[];
  movers?: number;
}

interface Position {
  ticker: string;
  cusip?: string;
  name: string;
  value: number;       // $M
  shares: number;
  weight: number;
  change: number;
  action: "new" | "increased" | "decreased" | "exited" | "unchanged";
}

interface QuarterChangeRow {
  key: string;
  ticker: string;
  cusip: string;
  name: string;
  latest?: Position;
  prior?: Position;
  latestShares: number | null;
  priorShares: number | null;
  shareChange: number | null;
  shareChangePct: number | null;
  portfolioWeight: number | null;
  priorPortfolioWeight: number | null;
  portfolioWeightDelta: number | null;
  action: Position["action"];
}

interface FundDetail {
  fund: Fund;
  filings: Filing[];
  latest?: Filing;
  prior?: Filing;
}

export default function Funds13F() {
  const { data: overview = [], isLoading } = useQuery<FundOverview[]>({
    queryKey: ["/api/13f/overview"],
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [railOpen, setRailOpen] = useState(true);
  const sel = selectedId ?? overview[0]?.fund.id ?? null;
  const selName = overview.find((o) => o.fund.id === sel)?.fund.name;

  const onSelect = (id: string) => {
    setSelectedId(id);
    // Mobile: fold the library away after a pick so the fund detail is in view.
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
      setRailOpen(false);
      requestAnimationFrame(() =>
        document.querySelector('[data-testid="panel-fund-rail"]')?.scrollIntoView({ block: "start" }),
      );
    }
  };

  return (
    <div className="p-3 grid grid-cols-1 gap-3 min-w-0" data-testid="page-13f">
      <ExplainerRow />

      {/* Below md the library stacks above the detail; on md+ it sits beside it while open. */}
      <div
        className={cn(
          "grid grid-cols-1 gap-3 min-w-0 items-start",
          railOpen && "md:grid-cols-[minmax(260px,320px)_minmax(0,1fr)]",
        )}
        data-testid="layout-13f"
      >
        <FundRail
          funds={overview}
          loading={isLoading}
          selected={sel}
          selectedName={selName}
          onSelect={onSelect}
          open={railOpen}
          onToggle={() => setRailOpen((o) => !o)}
        />
        {sel ? (
          <FundDetailView fundId={sel} />
        ) : (
          <Panel title="Select a fund">
            <div className="px-3 py-3 text-[12px] text-muted-foreground">No fund selected.</div>
          </Panel>
        )}
      </div>

      <AutomationFlowPanel />
      <CrossFundOverlap />
    </div>
  );
}

function ExplainerRow() {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="rounded-md border border-card-border bg-card/50 p-3 text-[12px]"
      data-testid="explainer-13f"
    >
      <button
        type="button"
        className="flex items-center gap-2 min-h-[44px] -my-2 text-foreground"
        onClick={() => setOpen((o) => !o)}
        data-testid="button-explainer-13f"
      >
        <Info size={13} className="text-primary" />
        <span className="font-medium">What is a 13F?</span>
        <ChevronRight
          size={12}
          className="text-muted-foreground"
          style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform 150ms" }}
        />
      </button>
      {open && (
        <p className="mt-2 text-muted-foreground leading-snug">
          Form 13F is a quarterly disclosure filed with the SEC by institutional managers
          with at least $100M in qualifying assets, listing US equity holdings as of the
          quarter-end. Filings are due 45 days after quarter-end. Because of the lag and
          long-only nature of the form, 13Fs are a useful but imperfect picture: shorts,
          derivatives, and non-US securities are excluded.
        </p>
      )}
    </div>
  );
}

const FEATURED_FUNDS = new Set(["tci", "pershing", "berkshire"]);

function FundRail({
  funds,
  loading,
  selected,
  selectedName,
  onSelect,
  open,
  onToggle,
}: {
  funds: FundOverview[];
  loading: boolean;
  selected: string | null;
  selectedName?: string;
  onSelect: (id: string) => void;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <section className="panel flex flex-col min-w-0" data-testid="panel-fund-rail" data-open={open ? "true" : "false"}>
      <button
        type="button"
        className={cn(
          "flex items-center gap-2 w-full min-h-[44px] px-3 py-2 text-left row-hover",
          open && "border-b border-card-border",
        )}
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="fund-library-list"
        data-testid="button-toggle-fund-rail"
      >
        <span className="panel-title shrink-0">Fund library</span>
        {open ? (
          <span className="text-[10px] text-muted-foreground/80 truncate">{funds.length} prepopulated</span>
        ) : (
          <span className="text-[12px] text-foreground font-medium truncate" data-testid="text-fund-rail-selected">
            {selectedName ?? "Select a fund"}
          </span>
        )}
        <ChevronDown
          size={16}
          className="ml-auto shrink-0 text-muted-foreground"
          style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 150ms" }}
          aria-hidden
        />
      </button>
      {open && (
      <ul id="fund-library-list" className="divide-row max-h-[640px] overflow-y-auto overscroll-contain">
        {loading && (
          <li className="px-3 py-3 text-[12px] text-muted-foreground">Loading…</li>
        )}
        {[...funds]
          .sort((a, b) => {
            const aFeat = FEATURED_FUNDS.has(a.fund.id) ? 0 : 1;
            const bFeat = FEATURED_FUNDS.has(b.fund.id) ? 0 : 1;
            return aFeat - bFeat;
          })
          .map((o) => {
          const isSel = o.fund.id === selected;
          const isFeatured = FEATURED_FUNDS.has(o.fund.id);
          return (
            <li key={o.fund.id}>
              <button
                type="button"
                className={cn(
                  "w-full min-h-[44px] text-left px-3 py-2 row-hover",
                  isFeatured && !isSel && "bg-[#0f2044] border-l-2 border-blue-500/60",
                  isFeatured && isSel && "bg-[#1a3460] border-l-2 border-blue-400",
                  !isFeatured && isSel && "bg-sidebar-accent/40",
                )}
                onClick={() => onSelect(o.fund.id)}
                data-testid={`fund-${o.fund.id}`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium text-[12.5px] truncate">{o.fund.name}</span>
                  <span className="text-[10px] text-muted-foreground/80">{o.fund.aum}</span>
                </div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {o.fund.manager} · {o.fund.style}
                </div>
                <div className="flex items-center gap-2 mt-1 text-[10.5px] text-muted-foreground/80">
                  <span className="num">{o.period ?? "—"}</span>
                  <span>·</span>
                  <span className="num">{o.totalValue ? fmtMoney(o.totalValue) : "—"} AUM (13F)</span>
                  {o.movers && o.movers > 0 ? (
                    <span className="ml-auto pill bg-primary/15 text-primary">{moverLabel(o.movers)}</span>
                  ) : null}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      )}
    </section>
  );
}

const SECTOR_HINTS: Record<string, string> = {
  AAPL: "Information Technology", MSFT: "Information Technology", GOOGL: "Communication Services",
  META: "Communication Services", NVDA: "Information Technology", AMZN: "Consumer Discretionary",
  TSLA: "Consumer Discretionary", AVGO: "Information Technology", TSM: "Information Technology",
  IVV: "Index ETF", SPY: "Index ETF", GLD: "Commodities ETF", EEM: "Index ETF",
  PG: "Consumer Staples", JNJ: "Health Care", KO: "Consumer Staples",
  CMG: "Consumer Discretionary", HLT: "Consumer Discretionary", QSR: "Consumer Discretionary",
  BN: "Financials", HHH: "Real Estate", ALL: "Financials",
  PANW: "Information Technology", FTNT: "Information Technology", MA: "Financials",
  NU: "Financials", SE: "Communication Services", MELI: "Consumer Discretionary",
  CRWD: "Information Technology", DASH: "Consumer Discretionary",
  ELV: "Health Care", UNH: "Health Care", PCG: "Utilities", CSX: "Industrials",
  DHR: "Health Care", GRBK: "Consumer Discretionary", CC: "Materials",
  AAP: "Consumer Discretionary", PENN: "Consumer Discretionary", VTRS: "Health Care",
  BKNG: "Consumer Discretionary", UBER: "Industrials", BABA: "Consumer Discretionary",
  ORCL: "Information Technology", MU: "Information Technology", JD: "Consumer Discretionary",
  SMCI: "Information Technology", GFI: "Materials",
};

function sectorFor(ticker: string): string {
  return SECTOR_HINTS[ticker] ?? "Other";
}

const PIE_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--primary))",
  "hsl(var(--muted-foreground))",
];

function FundDetailView({ fundId }: { fundId: string }) {
  const { data, isLoading } = useQuery<FundDetail>({ queryKey: ["/api/funds", fundId] });

  const positions: Position[] = useMemo(() => {
    if (!data?.latest) return [];
    return JSON.parse(data.latest.positions);
  }, [data]);

  const priorPositions: Position[] = useMemo(() => {
    if (!data?.prior) return [];
    return JSON.parse(data.prior.positions);
  }, [data]);

  const latestPositionsTotal = useMemo(
    () => positions.reduce((s, p) => s + p.value, 0),
    [positions],
  );
  const priorPositionsTotal = useMemo(
    () => priorPositions.reduce((s, p) => s + p.value, 0),
    [priorPositions],
  );
  const qoqRows = useMemo(
    () => buildQuarterChangeRows(positions, priorPositions, latestPositionsTotal, priorPositionsTotal),
    [positions, priorPositions, latestPositionsTotal, priorPositionsTotal],
  );

  const sectorBreakdown = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of positions) {
      const s = sectorFor(p.ticker);
      m.set(s, (m.get(s) ?? 0) + p.value);
    }
    return Array.from(m, ([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [positions]);

  if (isLoading || !data) {
    return (
      <Panel title="Loading…">
        <div className="px-3 py-3 text-[12px] text-muted-foreground">Fetching filing…</div>
      </Panel>
    );
  }

  const { fund, latest } = data;
  const movers = computeMovers(positions, priorPositions);
  const bySize = (a: Mover, b: Mover) => Math.abs(b.changePct ?? 0) - Math.abs(a.changePct ?? 0);
  const conviction = qoqRows.filter(
    (p) => p.shareChangePct !== null && Math.abs(p.shareChangePct) >= 15 && p.action !== "unchanged",
  );

  return (
    <div className="grid grid-cols-1 gap-3 min-w-0">
      <Panel
        title="New & exited positions"
        subtitle={`Movers this quarter · ${moverLabel(movers.length)} · new, exited, or size Δ ≥ ${MOVER_THRESHOLD_PCT}%`}
        testId="panel-movers"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-0">
          <MoverList title="New" items={movers.filter((m) => m.kind === "new")} tone="pos" />
          <MoverList title="Exited" items={movers.filter((m) => m.kind === "exited")} tone="neg" />
          <MoverList title={`Increased ≥${MOVER_THRESHOLD_PCT}%`} items={movers.filter((m) => m.kind === "increased").sort(bySize)} tone="pos" />
          <MoverList title={`Decreased ≥${MOVER_THRESHOLD_PCT}%`} items={movers.filter((m) => m.kind === "decreased").sort(bySize)} tone="neg" />
        </div>
      </Panel>

      <Panel
        title={fund.name}
        subtitle={`${fund.style} · CIK ${fund.cik}`}
        testId="panel-fund-header"
        actions={
          latest && (
            <span className="text-[10px] text-muted-foreground">
              <span className="num">{latest.period}</span> · filed {fmtDate(latest.filedAt)}
            </span>
          )
        }
      >
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-3 text-[11px]">
          <Stat label="Manager" value={fund.manager} />
          <Stat label="AUM (overall)" value={fund.aum} />
          <Stat label="13F value" value={latest ? fmtMoney(latest.totalValue) : "—"} />
          <Stat label="Positions" value={latest ? String(latest.numPositions) : "—"} />
        </div>
      </Panel>

      <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
        <Panel
          title="Quarter-to-quarter change"
          subtitle={`${data.prior?.period ?? "Prior"} → ${latest?.period ?? "Latest"} · share deltas + current portfolio weight (latest filing)`}
          testId="panel-positions"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead className="text-[10px] uppercase tracking-wider text-muted-foreground/80">
                <tr className="border-b border-card-border">
                  <th className="text-left px-3 py-2">CUSIP</th>
                  <th className="text-left px-3 py-2">Ticker</th>
                  <th className="text-left px-3 py-2">Name</th>
                  <th className="text-right num px-3 py-2">Prior shares</th>
                  <th className="text-right num px-3 py-2">Latest shares</th>
                  <th className="text-right num px-3 py-2"># Δ</th>
                  <th className="text-right num px-3 py-2">% Δ</th>
                  <th className="text-right num px-3 py-2">Portfolio Weight</th>
                  <th className="text-right num px-3 py-2">Wt Δ</th>
                  <th className="text-left px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {qoqRows.map((p) => (
                  <tr key={p.key} className="border-b border-card-border row-hover" data-testid={`position-${p.ticker}`}>
                    <td className="px-3 py-2 num text-muted-foreground">{p.cusip}</td>
                    <td className="px-3 py-2 font-medium text-foreground">{p.ticker}</td>
                    <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">{p.name}</td>
                    <td className="text-right num px-3 py-2">{formatShares(p.priorShares)}</td>
                    <td className="text-right num px-3 py-2">{formatShares(p.latestShares)}</td>
                    <td className={changeCellClass(p.shareChange)}>
                      {p.shareChange === null ? "N/A" : formatSignedInteger(p.shareChange)}
                    </td>
                    <td className={changeCellClass(p.shareChangePct)}>
                      {p.shareChangePct === null ? "N/A" : fmtPercent(p.shareChangePct, 0)}
                    </td>
                    <td className="text-right num px-3 py-2">
                      {p.portfolioWeight === null ? "N/A" : `${p.portfolioWeight.toFixed(1)}%`}
                    </td>
                    <td className={changeCellClass(p.portfolioWeightDelta)}>
                      {p.portfolioWeightDelta === null
                        ? "—"
                        : `${p.portfolioWeightDelta > 0 ? "+" : ""}${p.portfolioWeightDelta.toFixed(1)}pp`}
                    </td>
                    <td className="px-3 py-2">
                      <ActionPill action={p.action} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="grid grid-cols-1 gap-3 min-w-0">
          <Panel title="Sector composition" subtitle="By disclosed value" testId="panel-sectors">
            <div className="p-2" style={{ height: 220 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={sectorBreakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={42}
                    outerRadius={70}
                    paddingAngle={1.5}
                    stroke="hsl(var(--card))"
                    strokeWidth={1}
                  >
                    {sectorBreakdown.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <RTooltip
                    contentStyle={{
                      background: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--card-border))",
                      borderRadius: 4,
                      color: "hsl(var(--foreground))",
                      fontSize: 11,
                    }}
                    formatter={(v: number) => [`$${v.toFixed(0)}M`, ""]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="px-3 pb-2 grid grid-cols-1 gap-0.5 text-[11px]">
              {sectorBreakdown.slice(0, 6).map((s, i) => (
                <li key={s.name} className="flex items-center gap-2">
                  <span
                    className="inline-block w-2 h-2 rounded-sm"
                    style={{ background: PIE_COLORS[i % PIE_COLORS.length] }}
                  />
                  <span className="text-muted-foreground truncate flex-1">{s.name}</span>
                  <span className="num text-foreground">${s.value.toFixed(0)}M</span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Conviction moves" subtitle="QoQ Δ ≥ 15%" testId="panel-conviction">
            <ul className="divide-row">
              {conviction.length === 0 && (
                <li className="px-3 py-2 text-[11.5px] text-muted-foreground italic">No qualifying moves</li>
              )}
              {conviction.map((p) => (
                <li key={p.ticker} className="px-3 py-1.5 flex items-baseline justify-between text-[12px]" data-testid={`conviction-${p.ticker}`}>
                  <span className="font-medium">{p.ticker}</span>
                  <span className={cn(
                    "num",
                    (p.shareChangePct ?? 0) > 0 ? "delta-pos" : "delta-neg",
                  )}>{fmtPercent(p.shareChangePct ?? 0, 1)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm border border-card-border bg-card/50 px-2 py-1.5">
      <div className="text-[9px] uppercase tracking-wider text-muted-foreground/80">{label}</div>
      <div className="num text-[12px] font-medium text-foreground truncate">{value}</div>
    </div>
  );
}

function ActionPill({ action }: { action: Position["action"] }) {
  const style: Record<Position["action"], string> = {
    new:       "bg-[hsl(var(--pos)/0.18)] text-[hsl(var(--pos))]",
    increased: "bg-primary/15 text-primary",
    decreased: "bg-[hsl(var(--warn)/0.16)] text-[hsl(var(--warn))]",
    exited:    "bg-[hsl(var(--neg)/0.18)] text-[hsl(var(--neg))]",
    unchanged: "bg-muted text-muted-foreground",
  };
  return <span className={cn("pill", style[action])}>{action}</span>;
}

function positionKey(p: Position): string {
  return p.cusip || p.ticker;
}

function buildQuarterChangeRows(
  latest: Position[],
  prior: Position[],
  latestPositionsTotal: number,
  priorPositionsTotal: number,
): QuarterChangeRow[] {
  const latestMap = new Map(latest.map((p) => [positionKey(p), p]));
  const priorMap = new Map(prior.map((p) => [positionKey(p), p]));
  const keys = Array.from(new Set([...Array.from(latestMap.keys()), ...Array.from(priorMap.keys())]));

  return keys.map((key) => {
    const l = latestMap.get(key);
    const p = priorMap.get(key);
    const shareChange = l && p ? l.shares - p.shares : l ? l.shares : p ? -p.shares : null;
    const shareChangePct = l && p && p.shares !== 0
      ? (shareChange! / p.shares) * 100
      : l && !p
        ? null
        : !l && p
          ? -100
          : null;
    const portfolioWeight = l && latestPositionsTotal > 0
      ? (l.value / latestPositionsTotal) * 100
      : !l && p
        ? 0
        : null;
    const priorPortfolioWeight = p && priorPositionsTotal > 0
      ? (p.value / priorPositionsTotal) * 100
      : null;
    const portfolioWeightDelta =
      portfolioWeight !== null && priorPortfolioWeight !== null
        ? portfolioWeight - priorPortfolioWeight
        : portfolioWeight !== null && !p
          ? null   // new position — no prior weight to diff against
          : !l && priorPortfolioWeight !== null
            ? -priorPortfolioWeight  // exited — weight went to 0
            : null;
    const action: Position["action"] = !p
      ? "new"
      : !l
        ? "exited"
        : Math.abs(shareChange ?? 0) < 1
          ? "unchanged"
          : (shareChange ?? 0) > 0
            ? "increased"
            : "decreased";

    return {
      key,
      ticker: l?.ticker ?? p?.ticker ?? "—",
      cusip: l?.cusip ?? p?.cusip ?? "—",
      name: l?.name ?? p?.name ?? "—",
      latest: l,
      prior: p,
      latestShares: l?.shares ?? null,
      priorShares: p?.shares ?? null,
      shareChange,
      shareChangePct,
      portfolioWeight,
      priorPortfolioWeight,
      portfolioWeightDelta,
      action,
    };
  }).sort((a, b) => {
    const av = Math.max(a.latest?.value ?? 0, a.prior?.value ?? 0);
    const bv = Math.max(b.latest?.value ?? 0, b.prior?.value ?? 0);
    return bv - av;
  });
}

function formatShares(value: number | null): string {
  return value === null ? "N/A" : Math.round(value).toLocaleString();
}

function formatSignedInteger(value: number): string {
  const rounded = Math.round(value);
  return `${rounded > 0 ? "+" : ""}${rounded.toLocaleString()}`;
}

function changeCellClass(value: number | null): string {
  return cn(
    "text-right num px-3 py-2",
    value === null || Math.abs(value) < 0.5
      ? "delta-flat"
      : value > 0
        ? "delta-pos bg-[hsl(var(--pos)/0.10)]"
        : "delta-neg bg-[hsl(var(--neg)/0.12)]",
  );
}

function MoverList({
  title,
  items,
  tone,
}: {
  title: string;
  items: Mover[];
  tone: "pos" | "neg";
}) {
  return (
    <div className="border-b md:border-b-0 border-card-border md:[&:not(:last-child)]:border-r" data-testid={`movers-${title.split(" ")[0].toLowerCase()}`}>
      <div className="px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground/80 border-b border-card-border">
        {title} · <span className="num">{items.length}</span>
      </div>
      <ul className="divide-row">
        {items.length === 0 && (
          <li className="px-3 py-2 text-[11.5px] text-muted-foreground italic">None</li>
        )}
        {items.map((m) => (
          <li key={m.key} className="px-3 py-1.5 flex items-baseline justify-between gap-2 text-[12px]" data-testid={`mover-${m.ticker}`}>
            <div className="min-w-0 flex-1">
              <div className="truncate">
                <span className="font-medium">{m.ticker}</span>
                <span className="ml-2 text-muted-foreground">{m.name}</span>
              </div>
              {hasReport(m.ticker) && <ReportBadge ticker={m.ticker} />}
            </div>
            <span className={cn("num text-[11px] shrink-0", tone === "pos" ? "delta-pos" : "delta-neg")}>
              {m.kind === "new"
                ? `$${(m.latestValue ?? 0).toFixed(0)}M`
                : m.kind === "exited"
                  ? `$${(m.priorValue ?? 0).toFixed(0)}M`
                  : fmtPercent(m.changePct ?? 0, 1)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* "Hyperion Analysis Available" tag: shown for any ticker with a reports/<TICKER>.md file. */
function ReportBadge({ ticker }: { ticker: string }) {
  return (
    <a
      href={reportHref(getReport(ticker)?.ticker ?? ticker)}
      className="inline-flex items-center min-h-[44px] -my-2.5"
      data-testid={`badge-report-${ticker}`}
      aria-label={`Hyperion Analysis Available for ${ticker}: open report`}
    >
      <span className="pill bg-primary/15 text-primary border border-primary/40 hover:bg-primary/25">
        Hyperion Analysis Available
      </span>
    </a>
  );
}

function AutomationFlowPanel() {
  const steps = [
    { id: 1, title: "Fund list setup",        desc: "Curate ~13 funds, store CIKs in SQLite" },
    { id: 2, title: "Nightly poll",            desc: "data.sec.gov/submissions/CIK#######.json (rate-limited)" },
    { id: 3, title: "Filing fetch",            desc: "Pull infotable.xml for 13F-HR accession numbers" },
    { id: 4, title: "Parse & store",            desc: "Normalize, diff vs prior quarter, write to filings table" },
    { id: 5, title: "Alert (Phase 2)",          desc: "Email / push when a tracked fund files; Phase 2 affordance" },
  ];
  return (
    <Panel
      title="13F Automation Flow"
      subtitle="Polling pipeline · SEC EDGAR"
      testId="panel-automation"
      actions={<Layers size={12} className="text-muted-foreground" />}
    >
      <div className="p-3 grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        {steps.map((s) => (
          <div
            key={s.id}
            className={cn(
              "rounded-md border border-card-border bg-card/40 p-2.5",
              s.id === 5 && "opacity-70",
            )}
            data-testid={`flow-step-${s.id}`}
          >
            <div className="flex items-baseline justify-between">
              <span className="display text-[12px] font-semibold">Step {s.id}</span>
              {s.id === 5 && (
                <span className="pill bg-muted text-muted-foreground">Phase 2</span>
              )}
            </div>
            <div className="text-[12px] text-foreground font-medium mt-0.5">{s.title}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{s.desc}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function CrossFundOverlap() {
  return (
    <Panel
      title="Cross-fund Overlap Analysis"
      subtitle="Which names show up across multiple funds"
      testId="panel-overlap-comingsoon"
      actions={<span className="pill bg-muted text-muted-foreground">Coming in Phase 2</span>}
    >
      <div className="p-4 flex items-start gap-3 text-[12px] text-muted-foreground">
        <AlertCircle size={16} className="text-muted-foreground/80 mt-0.5" />
        <div>
          <div className="text-foreground font-medium mb-1">Phase 2 — coming soon</div>
          <p className="leading-snug max-w-prose">
            We'll compute symbol-level overlap matrices across the tracked fund universe,
            surface "smart money consensus" tickers, and let you filter by fund subset
            and sector. This affordance is intentionally disabled in the MVP.
          </p>
        </div>
      </div>
    </Panel>
  );
}
