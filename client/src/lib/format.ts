/* ----------------------------------------------------------------------
 * Number / date formatters used across the dashboard.
 * Keep this small — these are stable building blocks.
 * ---------------------------------------------------------------------- */

export function fmtNumber(
  value: number | null | undefined,
  opts: Intl.NumberFormatOptions = {},
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toLocaleString("en-US", { maximumFractionDigits: 2, ...opts });
}

export function fmtPrice(value: number, smallThreshold = 10): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: value < smallThreshold ? 4 : 2,
    maximumFractionDigits: value < smallThreshold ? 4 : 2,
  });
}

export function fmtPercent(value: number, fractionDigits = 2): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(fractionDigits)}%`;
}

export function fmtChange(value: number, fractionDigits = 2): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(fractionDigits)}`;
}

export function fmtMoney(usd: number): string {
  // Compact currency: $1.4B, $230M, $54.2T
  const abs = Math.abs(usd);
  const sign = usd < 0 ? "-" : "";
  if (abs >= 1e12) return `${sign}$${(usd / 1e12).toFixed(2)}T`;
  if (abs >= 1e9)  return `${sign}$${(usd / 1e9).toFixed(2)}B`;
  if (abs >= 1e6)  return `${sign}$${(usd / 1e6).toFixed(1)}M`;
  if (abs >= 1e3)  return `${sign}$${(usd / 1e3).toFixed(1)}K`;
  return `${sign}$${usd.toFixed(0)}`;
}

export function fmtRelative(iso: string): string {
  const d = new Date(iso).getTime();
  const diff = (Date.now() - d) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86_400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86_400)}d ago`;
}

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function deltaClass(value: number): string {
  if (value > 0.001) return "delta-pos";
  if (value < -0.001) return "delta-neg";
  return "delta-flat";
}

export function deltaArrow(value: number): string {
  if (value > 0.001) return "▲";
  if (value < -0.001) return "▼";
  return "■";
}
