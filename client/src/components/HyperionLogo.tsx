/* ----------------------------------------------------------------------
 * Hyperion mark — a stylized "H" derived from a vertical scan-line and a
 * truncated horizontal stroke that ends in a tick (the price-print mark).
 * Geometric, single-color, works at 18px and 200px. Inspired by Paul Rand
 * and Vignelli — one memorable shape, never decorative.
 * ---------------------------------------------------------------------- */
export function HyperionLogo({
  size = 24,
  className = "",
  withWordmark = false,
}: {
  size?: number;
  className?: string;
  withWordmark?: boolean;
}) {
  if (!withWordmark) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-label="Hyperion logomark"
        className={className}
      >
        <path
          d="M5 4 L5 28 M5 16 L22 16 M26 4 L26 28"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="square"
        />
        <circle cx="26" cy="16" r="2.2" fill="currentColor" />
      </svg>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-2 ${className}`}
      aria-label="Project Hyperion"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M5 4 L5 28 M5 16 L22 16 M26 4 L26 28"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="square"
        />
        <circle cx="26" cy="16" r="2.2" fill="currentColor" />
      </svg>
      <span className="display text-[15px] font-semibold tracking-tight">
        Hyperion
      </span>
    </span>
  );
}
