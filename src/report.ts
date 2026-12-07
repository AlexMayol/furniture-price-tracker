import fs from "node:fs";
import path from "node:path";
import type { Item, PriceHistory } from "./types";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const eur = (n: number) => `${n.toFixed(2)} €`;

function row(item: Item, history: PriceHistory): string {
  const entries = history[item.id] ?? [];
  const last = entries[entries.length - 1];
  const name = item.url.startsWith("https://")
    ? `<a href="${esc(item.url)}" rel="noopener">${esc(item.name)}</a>`
    : esc(item.name);
  if (!last) return `<tr><td>${name}</td><td>${esc(item.shop)}</td><td colspan="5" class="muted">no data yet</td></tr>`;

  const lowest = Math.min(...entries.map((e) => e.current_price));
  const prev = entries.length > 1 ? entries[entries.length - 2].current_price : null;
  const change =
    prev === null || prev === last.current_price
      ? ""
      : ` <small class="${last.current_price < prev ? "down" : "up"}">${last.current_price < prev ? "▼" : "▲"} ${eur(Math.abs(last.current_price - prev))}</small>`;
  const sale = last.on_sale
    ? `<span class="badge">-${last.discount_pct}%</span>`
    : "";

  return `<tr><td>${name}</td><td>${esc(item.shop)}</td>
<td class="num"><b>${eur(last.current_price)}</b>${change}</td>
<td class="num">${last.original_price ? `<s>${eur(last.original_price)}</s>` : ""}</td>
<td>${sale}</td>
<td class="num${last.current_price === lowest ? " best" : ""}">${eur(lowest)}</td>
<td>${esc(last.date)}</td></tr>`;
}

export function writeReport(items: Item[], history: PriceHistory, outDir: string): void {
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Furniture Price Tracker</title>
<style>
body{font:15px system-ui,sans-serif;margin:2rem auto;max-width:960px;padding:0 1rem;color:#222}
table{width:100%;border-collapse:collapse}th,td{padding:.55rem .6rem;border-bottom:1px solid #eee;text-align:left}
th{background:#f7f7f7;font-size:.8rem;color:#666}.num{text-align:right;white-space:nowrap}
.badge{background:#e53e3e;color:#fff;border-radius:4px;padding:1px 6px;font-weight:600}
.muted{color:#999}.down{color:#2f855a}.up{color:#e53e3e}.best{color:#2f855a;font-weight:600}a{color:#143c8a}
</style></head><body>
<h1>Furniture Price Tracker</h1>
<p class="muted">${items.length} items · updated ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC</p>
<div style="overflow-x:auto"><table><thead><tr><th>Item</th><th>Store</th><th class="num">Price</th><th class="num">Was</th><th>Sale</th><th class="num">Lowest seen</th><th>Last change</th></tr></thead>
<tbody>
${items.map((i) => row(i, history)).join("\n")}
</tbody></table></div></body></html>
`;
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html);
}
