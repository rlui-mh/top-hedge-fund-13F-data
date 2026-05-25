import { useQuery } from "@tanstack/react-query";
import type { Quote } from "@shared/schema";
import { Sparkline } from "./Sparkline";
import { fmtPrice, fmtPercent, fmtChange, deltaClass, deltaArrow } from "@/lib/format";
import { cn } from "@/lib/utils";

/* ----------------------------------------------------------------------
 * Tile rendering one Quote. Compact, monospace numerics, color-encoded
 * with shape (▲/▼/■) so it never relies on color alone.
 * ---------------------------------------------------------------------- */

export function QuoteTile({ q, dense = false }: { q: Quote; dense?: boolean }) {
  const cls = deltaClass(q.changePct);
  return (
    <div
      className="px-3 py-2 row-hover"
      data-testid={`quote-${q.symbol}`}
    >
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
    refetchInterval: 12_000, // gentle live-ish refresh
    staleTime: 0,
  });
}
