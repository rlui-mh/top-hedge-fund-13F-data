import type { ReactNode } from "react";

/* ----------------------------------------------------------------------
 * Tiny Markdown renderer for Hyperion reports (no dependency).
 * Supports: #/##/### headings, paragraphs, "- " bullet lists (with
 * two-space nested bullets), pipe tables (scroll inside their own
 * container), "> " blockquotes, "---" rules, **bold**, *italic*,
 * [text](url) links. External links open in a new tab; "#/..." links
 * stay in the app.
 * ---------------------------------------------------------------------- */

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\[([^\]]+)\]\(([^)\s]+)\))|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${keyBase}-${i++}`;
    if (m[1]) {
      const href = m[3];
      const external = /^https?:/i.test(href);
      out.push(
        <a
          key={k}
          href={href}
          className="text-primary underline underline-offset-2 decoration-primary/40 hover:decoration-primary break-words"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {inline(m[2], k)}
        </a>,
      );
    } else if (m[4]) {
      out.push(<strong key={k} className="font-semibold text-foreground">{inline(m[5], k)}</strong>);
    } else if (m[6]) {
      out.push(<em key={k}>{inline(m[7], k)}</em>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const splitRow = (line: string) =>
  line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());

interface ListItem { text: string; children: string[] }

export function Markdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;
  while (i < lines.length) {
    const line = lines[i];
    const k = `b${key++}`;
    if (!line.trim()) { i++; continue; }

    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const cls =
        level === 1
          ? "display text-[clamp(1.25rem,4.5vw,1.6rem)] font-semibold text-foreground mt-2"
          : level === 2
            ? "display text-[clamp(1.05rem,3.6vw,1.2rem)] font-semibold text-foreground mt-6 pt-4 border-t border-card-border"
            : "text-[1rem] font-semibold text-foreground mt-4";
      const Tag = (level === 1 ? "h1" : level === 2 ? "h2" : "h3") as "h1" | "h2" | "h3";
      blocks.push(<Tag key={k} className={cls}>{inline(h[2], k)}</Tag>);
      i++;
      continue;
    }

    if (/^---+\s*$/.test(line)) {
      blocks.push(<hr key={k} className="my-6 border-card-border" />);
      i++;
      continue;
    }

    if (line.startsWith(">")) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) buf.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push(
        <blockquote
          key={k}
          className="rounded-md border border-primary/40 bg-primary/10 px-4 py-3 text-[1rem] leading-relaxed text-foreground"
          data-testid="report-bluf"
        >
          {inline(buf.join(" "), k)}
        </blockquote>,
      );
      continue;
    }

    if (line.trim().startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cells = splitRow(lines[i]);
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      blocks.push(
        <div key={k} className="overflow-x-auto overscroll-x-contain rounded-md border border-card-border" data-testid="report-table">
          <table className="w-full text-[0.875rem] border-collapse">
            <thead className="bg-card/60">
              <tr>
                {head.map((c, ci) => (
                  <th key={ci} className="text-left font-medium text-muted-foreground px-3 py-2 border-b border-card-border align-bottom">
                    {inline(c, `${k}h${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {body.map((r, ri) => (
                <tr key={ri} className="border-b border-card-border last:border-b-0">
                  {r.map((c, ci) => (
                    <td key={ci} className={ci === 0 ? "px-3 py-2 text-foreground" : "px-3 py-2 text-muted-foreground"}>
                      {inline(c, `${k}r${ri}c${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (/^\s*- /.test(line)) {
      const items: ListItem[] = [];
      while (i < lines.length && /^\s*- /.test(lines[i])) {
        const l = lines[i];
        const nested = /^\s{2,}- /.test(l);
        const text = l.replace(/^\s*- /, "");
        if (nested && items.length) items[items.length - 1].children.push(text);
        else items.push({ text, children: [] });
        i++;
      }
      blocks.push(
        <ul key={k} className="list-disc pl-5 space-y-1.5 marker:text-muted-foreground">
          {items.map((it, ii) => (
            <li key={ii}>
              {inline(it.text, `${k}l${ii}`)}
              {it.children.length > 0 && (
                <ul className="list-[circle] pl-5 mt-1 space-y-1">
                  {it.children.map((c, ci) => <li key={ci}>{inline(c, `${k}l${ii}c${ci}`)}</li>)}
                </ul>
              )}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s|>|\s*- |\s*\||---+\s*$)/.test(lines[i])
    ) buf.push(lines[i++]);
    blocks.push(<p key={k}>{inline(buf.join(" "), k)}</p>);
  }
  return <div className="grid gap-4 text-[0.95rem] leading-relaxed text-foreground/90 min-w-0">{blocks}</div>;
}
