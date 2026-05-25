import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Panel } from "@/components/Panel";
import type { Company } from "@shared/schema";
import { fmtPercent, deltaClass, deltaArrow, fmtPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  Search,
  Shield,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Building2,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  Legend,
} from "recharts";

/* ----------------------------------------------------------------------
 * Tab 4 — Business Fundamentals
 * Search → company intelligence page (cached-style).
 * ---------------------------------------------------------------------- */

interface CompanyMeta {
  ticker: string;
  name: string;
  exchange: string;
  sector: string;
  industry: string;
}

interface CompanyDetail extends CompanyMeta {
  marketCap: string;
  pe: string;
  evEbitda: string;
  ttmRevenue: string;
  grossMargin: string;
  operatingMargin: string;
  netMargin: string;
  high52w: number;
  low52w: number;
  price: number;
  changePct: number;
  analystConsensus: {
    rating: string;
    pt: number;
    upside: number;
    coverage: number;
  };
  industryBrief: string;
  competitiveLandscape: string;
  competitors: {
    ticker: string;
    name: string;
    marketCap: string;
    revenue: string;
    grossMargin: string;
    pe: string;
  }[];
  positionAssessment: string;
  moat: { dimension: string; rating: string; note: string }[];
  risks: { title: string; severity: string; note: string }[];
  strategicMoves: { quarter: string; headline: string; detail: string }[];
  revenueTrend: { period: string; revenue: number; netIncome: number }[];
  marginTrend: { period: string; gross: number; operating: number; net: number }[];
  bullCase: string[];
  bearCase: string[];
}

export default function Fundamentals() {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const { data: results = [] } = useQuery<CompanyMeta[]>({
    queryKey: ["/api/companies/search", q],
    queryFn: async () => {
      const r = await apiRequest("GET", `/api/companies/search?q=${encodeURIComponent(q)}`);
      return r.json();
    },
  });

  // Default to NVDA on first load
  useEffect(() => {
    if (!selected && results.length > 0) {
      setSelected(results.find((r) => r.ticker === "NVDA")?.ticker ?? results[0].ticker);
    }
  }, [results, selected]);

  return (
    <div className="p-3 grid gap-3" data-testid="page-fundamentals">
      <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(280px, 320px) minmax(0, 1fr)" }}>
        <Panel title="Search" subtitle="Company or ticker" testId="panel-search">
          <div className="p-3">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground/70"
              />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="NVDA, Microsoft, …"
                className={cn(
                  "w-full pl-7 pr-3 py-1.5 text-[12.5px] rounded-sm",
                  "bg-card border border-card-border focus:border-primary outline-none",
                )}
                data-testid="input-search-company"
              />
            </div>
          </div>
          <ul className="divide-row max-h-[520px] overflow-y-auto overscroll-contain">
            {results.length === 0 && (
              <li className="px-3 py-2 text-[11.5px] text-muted-foreground italic">No results</li>
            )}
            {results.map((c) => (
              <li key={c.ticker}>
                <button
                  type="button"
                  className={cn(
                    "w-full text-left px-3 py-2 row-hover",
                    selected === c.ticker && "bg-sidebar-accent/40",
                  )}
                  onClick={() => setSelected(c.ticker)}
                  data-testid={`search-result-${c.ticker}`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-[13px]">{c.ticker}</span>
                    <span className="text-[10px] text-muted-foreground/80">{c.exchange}</span>
                  </div>
                  <div className="text-[11.5px] text-muted-foreground truncate">{c.name}</div>
                  <div className="text-[10.5px] text-muted-foreground/70 truncate">{c.industry}</div>
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        {selected ? (
          <CompanyIntel ticker={selected} />
        ) : (
          <Panel title="Select a company">
            <div className="px-3 py-3 text-[12px] text-muted-foreground">
              Search for a ticker or pick a name on the left to load the intelligence page.
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}

function CompanyIntel({ ticker }: { ticker: string }) {
  const { data: c, isLoading } = useQuery<CompanyDetail>({
    queryKey: ["/api/companies", ticker],
  });

  if (isLoading || !c) {
    return (
      <Panel title="Loading…">
        <div className="px-3 py-3 text-[12px] text-muted-foreground">Compiling intelligence…</div>
      </Panel>
    );
  }

  return (
    <div className="grid gap-3">
      <Header c={c} />
      <KpiStrip c={c} />

      <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr)" }}>
        <IndustryBrief c={c} />
        <MoatPanel c={c} />
      </div>

      <Competitors c={c} />

      <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)" }}>
        <RevenueChart c={c} />
        <MarginChart c={c} />
      </div>

      <div className="grid gap-3" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)" }}>
        <BullBearCase c={c} mode="bull" />
        <BullBearCase c={c} mode="bear" />
      </div>

      <StrategicMoves c={c} />
      <Risks c={c} />
    </div>
  );
}

function Header({ c }: { c: CompanyDetail }) {
  return (
    <Panel testId="panel-company-header">
      <div className="p-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <div className="flex items-center gap-2">
          <Building2 size={16} className="text-primary" />
          <span className="display text-lg font-semibold text-foreground">{c.name}</span>
          <span className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            {c.ticker} · {c.exchange}
          </span>
        </div>
        <div className="ml-auto flex items-baseline gap-3">
          <span className="num text-lg font-medium text-foreground">${fmtPrice(c.price)}</span>
          <span className={cn("num text-[12px]", deltaClass(c.changePct))}>
            {deltaArrow(c.changePct)} {fmtPercent(c.changePct)}
          </span>
        </div>
      </div>
      <div className="px-4 pb-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span>{c.sector}</span>
        <span>·</span>
        <span>{c.industry}</span>
        <span>·</span>
        <span>52w: <span className="num text-foreground">${fmtPrice(c.low52w)}</span>–<span className="num text-foreground">${fmtPrice(c.high52w)}</span></span>
      </div>
    </Panel>
  );
}

function KpiStrip({ c }: { c: CompanyDetail }) {
  const items = [
    { label: "Market cap", value: c.marketCap },
    { label: "P/E", value: c.pe },
    { label: "EV/EBITDA", value: c.evEbitda },
    { label: "TTM revenue", value: c.ttmRevenue },
    { label: "Gross margin", value: c.grossMargin },
    { label: "Operating margin", value: c.operatingMargin },
    { label: "Net margin", value: c.netMargin },
    {
      label: `Consensus (${c.analystConsensus.coverage} analysts)`,
      value: `${c.analystConsensus.rating} · PT $${c.analystConsensus.pt}`,
      sub: `${c.analystConsensus.upside > 0 ? "+" : ""}${c.analystConsensus.upside.toFixed(1)}% upside`,
    },
  ];
  return (
    <div
      className="grid gap-2"
      style={{ gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}
      data-testid="kpi-strip"
    >
      {items.map((it) => (
        <div
          key={it.label}
          className="rounded-md border border-card-border bg-card/60 px-3 py-2"
          data-testid={`kpi-${it.label.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`}
        >
          <div className="text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground/80">
            {it.label}
          </div>
          <div className="num text-[14px] font-medium text-foreground mt-0.5">{it.value}</div>
          {"sub" in it && it.sub && (
            <div className="text-[10.5px] text-muted-foreground mt-0.5">{it.sub}</div>
          )}
        </div>
      ))}
    </div>
  );
}

function IndustryBrief({ c }: { c: CompanyDetail }) {
  return (
    <Panel
      title="Industry mechanics"
      subtitle="Grounded in 10-K language"
      testId="panel-industry"
    >
      <div className="p-3 space-y-3 text-[12px] leading-[1.6]">
        <div>
          <h4 className="display text-[12px] font-semibold text-foreground mb-1">Business model</h4>
          <p className="text-muted-foreground">{c.industryBrief}</p>
        </div>
        <div>
          <h4 className="display text-[12px] font-semibold text-foreground mb-1">Competitive landscape</h4>
          <p className="text-muted-foreground">{c.competitiveLandscape}</p>
        </div>
        <div>
          <h4 className="display text-[12px] font-semibold text-foreground mb-1">Position assessment</h4>
          <p className="text-muted-foreground">{c.positionAssessment}</p>
        </div>
      </div>
    </Panel>
  );
}

function MoatPanel({ c }: { c: CompanyDetail }) {
  return (
    <Panel
      title="Moat ratings"
      testId="panel-moat"
      actions={<Shield size={12} className="text-muted-foreground" />}
    >
      <ul className="divide-row">
        {c.moat.map((m) => (
          <li key={m.dimension} className="px-3 py-2" data-testid={`moat-${m.dimension}`}>
            <div className="flex items-baseline justify-between gap-2 mb-0.5">
              <span className="font-medium text-[12.5px]">{m.dimension}</span>
              <span className={cn(
                "pill",
                m.rating === "Strong" ? "bg-[hsl(var(--pos)/0.18)] text-[hsl(var(--pos))]"
                : m.rating === "Moderate" ? "bg-primary/15 text-primary"
                : "bg-muted text-muted-foreground",
              )}>{m.rating}</span>
            </div>
            <div className="text-[11px] text-muted-foreground">{m.note}</div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Competitors({ c }: { c: CompanyDetail }) {
  return (
    <Panel title="Competitors" subtitle="Per filing language" testId="panel-competitors">
      <div className="overflow-x-auto">
        <table className="w-full text-[12px]">
          <thead className="text-[10px] uppercase tracking-wider text-muted-foreground/80">
            <tr className="border-b border-card-border">
              <th className="text-left px-3 py-2">Ticker</th>
              <th className="text-left px-3 py-2">Name</th>
              <th className="text-right num px-3 py-2">Market cap</th>
              <th className="text-right num px-3 py-2">Revenue</th>
              <th className="text-right num px-3 py-2">Gross margin</th>
              <th className="text-right num px-3 py-2">P/E</th>
            </tr>
          </thead>
          <tbody>
            {c.competitors.map((cp) => (
              <tr key={cp.ticker} className="border-b border-card-border row-hover" data-testid={`competitor-${cp.ticker}`}>
                <td className="px-3 py-2 font-medium text-foreground">{cp.ticker}</td>
                <td className="px-3 py-2 text-muted-foreground">{cp.name}</td>
                <td className="text-right num px-3 py-2">{cp.marketCap}</td>
                <td className="text-right num px-3 py-2">{cp.revenue}</td>
                <td className="text-right num px-3 py-2">{cp.grossMargin}</td>
                <td className="text-right num px-3 py-2">{cp.pe}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

const CHART_AXIS = { fontSize: 10, fill: "hsl(var(--muted-foreground))" };
const CHART_TOOLTIP = {
  background: "hsl(var(--popover))",
  border: "1px solid hsl(var(--card-border))",
  borderRadius: 4,
  color: "hsl(var(--foreground))",
  fontSize: 11,
};

function RevenueChart({ c }: { c: CompanyDetail }) {
  return (
    <Panel title="Revenue & Net Income" subtitle="USD billions" testId="panel-revenue-chart">
      <div className="p-2" style={{ height: 240 }}>
        <ResponsiveContainer>
          <BarChart data={c.revenueTrend} margin={{ left: -10, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid stroke="hsl(var(--card-border))" strokeDasharray="2 2" vertical={false} />
            <XAxis dataKey="period" {...CHART_AXIS} axisLine={false} tickLine={false} />
            <YAxis {...CHART_AXIS} axisLine={false} tickLine={false} width={32} />
            <RTooltip contentStyle={CHART_TOOLTIP} cursor={{ fill: "hsl(var(--muted) / 0.2)" }} />
            <Legend wrapperStyle={{ fontSize: 10, color: "hsl(var(--muted-foreground))" }} />
            <Bar dataKey="revenue"   name="Revenue"    fill="hsl(var(--chart-1))" radius={[2, 2, 0, 0]} />
            <Bar dataKey="netIncome" name="Net Income" fill="hsl(var(--chart-2))" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function MarginChart({ c }: { c: CompanyDetail }) {
  return (
    <Panel title="Margin trend" subtitle="Gross · Operating · Net (%)" testId="panel-margin-chart">
      <div className="p-2" style={{ height: 240 }}>
        <ResponsiveContainer>
          <LineChart data={c.marginTrend} margin={{ left: -10, right: 8, top: 8, bottom: 0 }}>
            <CartesianGrid stroke="hsl(var(--card-border))" strokeDasharray="2 2" vertical={false} />
            <XAxis dataKey="period" {...CHART_AXIS} axisLine={false} tickLine={false} />
            <YAxis {...CHART_AXIS} axisLine={false} tickLine={false} width={28} unit="%" />
            <RTooltip contentStyle={CHART_TOOLTIP} />
            <Legend wrapperStyle={{ fontSize: 10, color: "hsl(var(--muted-foreground))" }} />
            <Line type="monotone" dataKey="gross"     name="Gross"     stroke="hsl(var(--chart-1))" strokeWidth={2} dot />
            <Line type="monotone" dataKey="operating" name="Operating" stroke="hsl(var(--chart-2))" strokeWidth={2} dot />
            <Line type="monotone" dataKey="net"        name="Net"       stroke="hsl(var(--chart-3))" strokeWidth={2} dot />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function BullBearCase({ c, mode }: { c: CompanyDetail; mode: "bull" | "bear" }) {
  const items = mode === "bull" ? c.bullCase : c.bearCase;
  const tone = mode === "bull" ? "pos" : "neg";
  const Icon = mode === "bull" ? TrendingUp : TrendingDown;
  return (
    <Panel
      title={mode === "bull" ? "Bull case" : "Bear case"}
      subtitle="AI-synthesized · MVP"
      testId={`panel-${mode}-case`}
      actions={
        <Icon
          size={12}
          className={tone === "pos" ? "text-[hsl(var(--pos))]" : "text-[hsl(var(--neg))]"}
        />
      }
    >
      <ol className="divide-row">
        {items.map((it, i) => (
          <li key={i} className="px-3 py-2 flex gap-2 text-[12px]" data-testid={`${mode}-${i}`}>
            <span className={cn(
              "num text-[11px] mt-0.5",
              tone === "pos" ? "text-[hsl(var(--pos))]" : "text-[hsl(var(--neg))]",
            )}>
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="text-foreground leading-snug">{it}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function StrategicMoves({ c }: { c: CompanyDetail }) {
  return (
    <Panel
      title="Strategic moves"
      subtitle="Last 4 quarters"
      testId="panel-strategic-moves"
    >
      <ul className="divide-row">
        {c.strategicMoves.map((m, i) => (
          <li key={i} className="px-3 py-2" data-testid={`move-${i}`}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium text-[12.5px]">{m.headline}</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground/80">
                {m.quarter}
              </span>
            </div>
            <div className="text-[11.5px] text-muted-foreground leading-snug">{m.detail}</div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Risks({ c }: { c: CompanyDetail }) {
  return (
    <Panel
      title="Risks"
      subtitle="Per filings + market structure"
      testId="panel-risks"
      actions={<AlertTriangle size={12} className="text-muted-foreground" />}
    >
      <ul className="divide-row">
        {c.risks.map((r, i) => (
          <li key={i} className="px-3 py-2" data-testid={`risk-${i}`}>
            <div className="flex items-baseline justify-between gap-2 mb-0.5">
              <span className="font-medium text-[12.5px]">{r.title}</span>
              <span className={cn(
                "pill",
                r.severity === "high" ? "bg-[hsl(var(--neg)/0.18)] text-[hsl(var(--neg))]"
                : r.severity === "medium" ? "bg-[hsl(var(--warn)/0.16)] text-[hsl(var(--warn))]"
                : "bg-muted text-muted-foreground",
              )}>{r.severity} severity</span>
            </div>
            <div className="text-[11.5px] text-muted-foreground leading-snug">{r.note}</div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
