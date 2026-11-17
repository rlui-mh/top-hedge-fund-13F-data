import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { Markdown } from "@/components/Markdown";
import type { Report } from "@/lib/reports";

/* One Hyperion Analysis report (#/<TICKER>), rendered from reports/<TICKER>.md. */
export default function ReportPage({ report }: { report: Report }) {
  useEffect(() => {
    document.getElementById("main-scroll")?.scrollTo({ top: 0 });
    const prev = document.title;
    document.title = `${report.ticker} — Hyperion Analysis`;
    return () => {
      document.title = prev;
    };
  }, [report.ticker]);

  return (
    <article
      className="mx-auto w-full max-w-[760px] px-4 py-4 sm:px-6 sm:py-6 grid gap-4 min-w-0"
      data-testid={`page-report-${report.ticker}`}
    >
      <a
        href="#/"
        className="inline-flex items-center gap-2 min-h-[44px] self-start text-[0.9rem] text-primary hover:underline"
        data-testid="link-back-13f"
      >
        <ArrowLeft size={16} /> Back to 13F Tracker
      </a>
      <header className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[0.75rem] uppercase tracking-[0.14em] text-muted-foreground">
          <span className="pill bg-primary/15 text-primary">Hyperion Analysis</span>
          <span className="num">{report.ticker}</span>
          <span>·</span>
          <span>{report.company}</span>
        </div>
        <h1 className="display text-[clamp(1.3rem,5vw,1.75rem)] font-semibold leading-tight text-foreground">
          {report.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-[0.8rem] text-muted-foreground">
          {report.score !== undefined ? (
            <span className="pill bg-card text-foreground border border-card-border" data-testid="report-score">
              Hohn-first score {report.score}/100{report.band ? ` · ${report.band}` : ""}
            </span>
          ) : report.band ? (
            <span className="pill bg-card text-foreground border border-card-border" data-testid="report-score">
              Hohn-first: {report.band}
            </span>
          ) : null}
          {report.asOf && <span>{report.asOf}</span>}
        </div>
      </header>
      <Markdown source={report.body} />
      <a
        href="#/"
        className="inline-flex items-center gap-2 min-h-[44px] self-start text-[0.9rem] text-primary hover:underline"
      >
        <ArrowLeft size={16} /> Back to 13F Tracker
      </a>
    </article>
  );
}
