import { useEffect, useState, type ReactNode } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtTime } from "@/lib/format";

/* ----------------------------------------------------------------------
 * Terminal-style shell.
 *  - header   (route title + market session + ticker clock)
 *  - main     (single primary scroll region with overscroll-contain)
 *
 * No mobile drawer: dashboard is desktop-first per spec, but layout
 * collapses to a single column on narrow viewports rather than breaking.
 * ---------------------------------------------------------------------- */

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function sessionLabel(now: Date) {
  // Crude US market session indicator (in viewer's local timezone — labeled).
  const utc = now.getUTCHours();
  const dow = now.getUTCDay();
  if (dow === 0 || dow === 6) return { label: "Closed (Wknd)", state: "off" as const };
  // ~14:30–21:00 UTC = 9:30–16:00 ET regular session (ignoring DST nuance for indicator)
  if (utc >= 14 && utc < 21) return { label: "Regular session", state: "on" as const };
  if (utc >= 21 && utc < 24) return { label: "After-hours", state: "post" as const };
  if (utc >= 8 && utc < 14) return { label: "Pre-market", state: "pre" as const };
  return { label: "Closed", state: "off" as const };
}

export function AppShell({ children }: { children: ReactNode }) {
  const now = useClock();
  const session = sessionLabel(now);

  return (
    <div
      className="grid h-dvh w-full overflow-hidden"
      style={{ gridTemplateRows: "44px 1fr" }}
    >
      {/* Header */}
      <header
        className="flex items-center justify-between gap-3 px-4 border-b border-card-border bg-background/80 backdrop-blur"
        data-testid="header"
      >
        <div className="flex items-center gap-3 min-w-0">
          <h1
            className="display text-base font-semibold tracking-tight text-foreground truncate"
            data-testid="text-page-title"
          >
            13F Tracker
          </h1>
          <span className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground/70 hidden sm:inline">
            Investor Intelligence Terminal
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 text-[11px] shrink-0">
          <SessionPill session={session} />
          <div className="flex items-center gap-1.5 text-muted-foreground" data-testid="text-clock">
            <Clock size={12} />
            <span className="num">{fmtTime(now.toISOString())}</span>
            <span className="text-muted-foreground/60">UTC{now.getTimezoneOffset() === 0 ? "" : ""}</span>
          </div>
        </div>
      </header>

      {/* Main scroll region (the only one) */}
      <main
        id="main-scroll"
        className="overflow-y-auto overflow-x-hidden overscroll-contain min-w-0"
        data-testid="main"
      >
        {children}
      </main>
    </div>
  );
}

function SessionPill({
  session,
}: {
  session: { label: string; state: "on" | "off" | "pre" | "post" };
}) {
  const colorMap = {
    on:   "bg-[hsl(var(--pos))]",
    pre:  "bg-[hsl(var(--warn))]",
    post: "bg-[hsl(var(--warn))]",
    off:  "bg-muted-foreground",
  };
  return (
    <span
      className="inline-flex items-center gap-1.5 text-muted-foreground whitespace-nowrap"
      data-testid="status-session"
    >
      <span className={cn("inline-block w-1.5 h-1.5 rounded-full", colorMap[session.state])} />
      {session.label}
    </span>
  );
}
