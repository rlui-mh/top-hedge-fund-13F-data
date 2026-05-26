import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Quote, QuoteDriver } from "@shared/schema";
import { Sparkline } from "./Sparkline";
import { fmtPrice, fmtPercent, fmtChange, deltaClass, deltaArrow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ExternalLink } from "lucide-react";

/* ----------------------------------------------------------------------
 * QuoteTile — renders one Quote row.
 *
 * When a `driver` is passed:
 *   - Row 3: inline italic tag (≤ 6 words) always visible
 *   - Hover: popover with full sentence + source links
 * ---------------------------------------------------------------------- */

export function QuoteTile({
  q,
  driver,
  dense = false,
}: {
  q: Quote;
  driver?: QuoteDriver;
  dense?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const cls = deltaClass(q.changePct);

  return (
    <div
      className="px-3 py-2 row-hover relative"
      data-testid={`quote-${q.symbol}`}
      onMouseEnter={() => driver && setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {/* Row 1: name + price */}
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="font-medium text-foreground text-[12px] whitespace-nowrap">{q.name}</span>
          <span className="text-[9px] uppercase tracking-wider text-muted-foreground/60 shrink-0">
            {q.symbol}
          </span>
        </div>
        <div className="num text-[13px] font-medium text-foreground shrink-0">
          {fmtPrice(q.price)}
        </div>
      </div>

      {/* Row 2: unit/sparkline + delta */}
      <div className="flex items-center justify-between gap-2 mt-0.5">
        <div className="flex items-center gap-2 min-w-0">
          {!dense && (
            <span className="text-[10px] text-muted-foreground/70 truncate">
              {q.unit ?? labelForGroup(q.group)}
            </span>
          )}
          <Sparkline data={q.spark ?? []} width={56} height={16} />
        </div>
        <div className={cn("num text-[11px] flex items-center gap-1 justify-end shrink-0", cls)}>
          <span aria-hidden="true">{deltaArrow(q.changePct)}</span>
          <span>{fmtChange(q.change)}</span>
          <span className="text-muted-foreground/60">·</span>
          <span>{fmtPercent(q.changePct)}</span>
        </div>
      </div>

      {/* Row 3: inline driver tag — always visible when driver is loaded */}
      {driver && (
        <div className="mt-0.5 text-[10px] text-muted-foreground/60 italic truncate">
          {driver.tag}
        </div>
      )}

      {/* Hover tooltip with full sentence + sources */}
      {open && driver && (
        <div
          className="absolute left-0 right-0 top-full z-50 mt-1 rounded-md border border-card-border bg-popover shadow-xl p-2.5 text-[11px]"
          style={{ minWidth: 280 }}
        >
          <p className="text-foreground leading-snug mb-2">{driver.sentence}</p>
          {driver.sources.length > 0 && (
            <ul className="space-y-0.5 border-t border-card-border pt-1.5">
              {driver.sources.map((s, i) => (
                <li key={i}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <span className="truncate max-w-[210px]">{s.title}</span>
                    <span className="text-muted-foreground/60 shrink-0">· {s.source}</span>
                    <ExternalLink size={8} className="shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function labelForGroup(g: Quote["group"]) {
  switch (g) {
    case "equity": return "Index";
    case "commodity": return "Commodity";
    case "fx": return "FX";
    case "rates": return "Treasury";
    case "crypto": return "Crypto";
  }
}

export function useQuotes() {
  return useQuery<Quote[]>({
    queryKey: ["/api/quotes"],
    refetchInterval: 12_000,
    staleTime: 0,
  });
}

export function useQuoteDrivers() {
  return useQuery<QuoteDriver[]>({
    queryKey: ["/api/quotes/drivers"],
    refetchInterval: 2 * 60 * 60 * 1000, // re-fetch every 2h
    staleTime: 2 * 60 * 60 * 1000,
  });
}
