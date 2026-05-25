import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, Cpu, Building2, Wallet, ChevronsLeft, Clock, Circle } from "lucide-react";
import { HyperionLogo } from "./HyperionLogo";
import { cn } from "@/lib/utils";
import { fmtTime } from "@/lib/format";

/* ----------------------------------------------------------------------
 * Terminal-style shell.
 *  - sidebar  (fixed nav, dense)
 *  - header   (route title + market session + ticker clock)
 *  - main     (single primary scroll region with overscroll-contain)
 *
 * No mobile drawer: dashboard is desktop-first per spec, but layout
 * collapses to a single column on narrow viewports rather than breaking.
 * ---------------------------------------------------------------------- */

const NAV = [
  { href: "/",            label: "Macro Pulse",       short: "MAC", icon: Activity,  testid: "nav-macro" },
  { href: "/ai",          label: "AI & Semis",         short: "AI",  icon: Cpu,       testid: "nav-ai" },
  { href: "/13f",         label: "13F Tracker",        short: "13F", icon: Wallet,    testid: "nav-13f" },
  { href: "/companies",   label: "Fundamentals",       short: "FND", icon: Building2, testid: "nav-companies" },
] as const;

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
  const [location] = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const now = useClock();
  const session = sessionLabel(now);

  const active =
    NAV.find((n) =>
      n.href === "/" ? location === "/" : location.startsWith(n.href),
    ) ?? NAV[0];

  return (
    <div
      className="grid h-dvh w-full overflow-hidden"
      style={{
        gridTemplateColumns: collapsed ? "52px 1fr" : "208px 1fr",
        gridTemplateRows: "44px 1fr",
        transition: "grid-template-columns 180ms ease",
      }}
    >
      {/* Sidebar */}
      <aside
        className="row-span-2 flex flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground overflow-hidden"
        data-testid="sidebar"
      >
        <div className="flex items-center justify-between h-11 px-3 border-b border-sidebar-border">
          <div className="text-primary">
            <HyperionLogo withWordmark={!collapsed} />
          </div>
          <button
            type="button"
            aria-label="Toggle sidebar"
            className="text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setCollapsed((c) => !c)}
            data-testid="button-toggle-sidebar"
          >
            <ChevronsLeft
              size={14}
              style={{ transform: collapsed ? "rotate(180deg)" : "none", transition: "transform 200ms" }}
            />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overscroll-contain scrollbar-thin py-2 px-1.5">
          <div className="px-1.5 pb-1 pt-2 text-[9px] uppercase tracking-[0.18em] text-muted-foreground/70">
            {!collapsed && "Workspaces"}
          </div>
          {NAV.map(({ href, label, short, icon: Icon, testid }) => {
            const isActive =
              href === "/" ? location === "/" : location.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                data-testid={testid}
                className={cn(
                  "flex items-center gap-2 px-2 py-1.5 rounded-sm text-[12px] transition-colors",
                  "hover:bg-sidebar-accent",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground",
                )}
                title={collapsed ? label : undefined}
              >
                <Icon size={14} className="shrink-0" />
                <span className={cn("truncate", collapsed && "hidden")}>{label}</span>
                {!collapsed && (
                  <span className="ml-auto text-[9px] tracking-widest text-muted-foreground/70">
                    {short}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="border-t border-sidebar-border p-3 text-[10px] text-muted-foreground/80 leading-tight">
            <div className="flex items-center gap-1.5">
              <Circle size={6} className="fill-primary text-primary" />
              <span>v0.1 · single-user local build</span>
            </div>
            <div className="mt-1 text-muted-foreground/60">
              Data is demo / mock. See provider seams.
            </div>
          </div>
        )}
      </aside>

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
            {active.label}
          </h1>
          <span className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground/70 hidden sm:inline">
            Investor Intelligence Terminal
          </span>
        </div>

        <div className="flex items-center gap-4 text-[11px]">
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
        className="overflow-y-auto overscroll-contain"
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
      className="inline-flex items-center gap-1.5 text-muted-foreground"
      data-testid="status-session"
    >
      <span className={cn("inline-block w-1.5 h-1.5 rounded-full", colorMap[session.state])} />
      {session.label}
    </span>
  );
}
