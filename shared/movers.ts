/* ----------------------------------------------------------------------
 * 13F "movers" — shared by the server overview and the fund detail view
 * so the counts on the fund list always match the Movers panel.
 *
 * A position is a mover when, comparing the latest filing with the prior
 * one, it is:
 *   - new       (not held in the prior filing)
 *   - exited    (held in the prior filing, gone from the latest)
 *   - increased (size up   ≥ 10% QoQ)
 *   - decreased (size down ≥ 10% QoQ)
 * Size change uses share counts when both filings report them, otherwise
 * the reported value.
 * ---------------------------------------------------------------------- */

export const MOVER_THRESHOLD_PCT = 10;

export interface MoverPosition {
  ticker: string;
  cusip?: string;
  name: string;
  value: number;
  shares: number;
}

export type MoverKind = "new" | "exited" | "increased" | "decreased";

export interface Mover {
  key: string;
  ticker: string;
  name: string;
  kind: MoverKind;
  /** QoQ % change in size (null for new positions, -100 for exits). */
  changePct: number | null;
  basis: "shares" | "value" | null;
  latestValue: number | null;
  priorValue: number | null;
}

export function moverKey(p: { cusip?: string; ticker: string }): string {
  return p.cusip || p.ticker;
}

function sizeChangePct(l: MoverPosition, p: MoverPosition): { pct: number; basis: "shares" | "value" } | null {
  if (Number.isFinite(l.shares) && Number.isFinite(p.shares) && p.shares > 0 && l.shares > 0) {
    return { pct: ((l.shares - p.shares) / p.shares) * 100, basis: "shares" };
  }
  if (Number.isFinite(l.value) && Number.isFinite(p.value) && p.value > 0) {
    return { pct: ((l.value - p.value) / p.value) * 100, basis: "value" };
  }
  return null;
}

/** Movers between two filings. With no prior filing there is nothing to compare, so no movers. */
export function computeMovers(latest: MoverPosition[], prior: MoverPosition[]): Mover[] {
  if (prior.length === 0) return [];
  const latestMap = new Map(latest.map((p) => [moverKey(p), p]));
  const priorMap = new Map(prior.map((p) => [moverKey(p), p]));
  const out: Mover[] = [];

  for (const [key, l] of Array.from(latestMap)) {
    const p = priorMap.get(key);
    if (!p) {
      out.push({ key, ticker: l.ticker, name: l.name, kind: "new", changePct: null, basis: null, latestValue: l.value, priorValue: null });
      continue;
    }
    const ch = sizeChangePct(l, p);
    if (ch && Math.abs(ch.pct) >= MOVER_THRESHOLD_PCT) {
      out.push({
        key, ticker: l.ticker, name: l.name,
        kind: ch.pct > 0 ? "increased" : "decreased",
        changePct: ch.pct, basis: ch.basis, latestValue: l.value, priorValue: p.value,
      });
    }
  }
  for (const [key, p] of Array.from(priorMap)) {
    if (!latestMap.has(key)) {
      out.push({ key, ticker: p.ticker, name: p.name, kind: "exited", changePct: -100, basis: null, latestValue: null, priorValue: p.value });
    }
  }
  return out;
}

export function moverLabel(n: number): string {
  return `${n} ${n === 1 ? "mover" : "movers"}`;
}
