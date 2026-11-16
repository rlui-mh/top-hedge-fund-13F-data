import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/* Reusable terminal-style panel: tight padding, low-contrast header bar. */
export function Panel({
  title,
  subtitle,
  actions,
  children,
  className,
  bodyClassName,
  testId,
}: {
  title?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  testId?: string;
}) {
  return (
    <section
      className={cn("panel flex flex-col min-w-0", className)}
      data-testid={testId}
    >
      {(title || actions) && (
        <header className="panel-header gap-2 flex-wrap">
          <div className="flex items-baseline gap-2 min-w-0">
            {title && (
              <h2 className="panel-title truncate" data-testid={testId ? `${testId}-title` : undefined}>
                {title}
              </h2>
            )}
            {subtitle && (
              <span className="text-[10px] text-muted-foreground/80 truncate">
                {subtitle}
              </span>
            )}
          </div>
          {actions && <div className="flex items-center gap-1.5">{actions}</div>}
        </header>
      )}
      <div className={cn("flex-1 min-h-0", bodyClassName)}>{children}</div>
    </section>
  );
}

export function PanelRow({
  label,
  value,
  hint,
  className,
  testId,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
  testId?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-3 px-3 py-2 text-xs",
        className,
      )}
      data-testid={testId}
    >
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">
        <span className="num font-medium text-foreground">{value}</span>
        {hint && (
          <span className="ml-1.5 text-[11px] text-muted-foreground">{hint}</span>
        )}
      </span>
    </div>
  );
}
