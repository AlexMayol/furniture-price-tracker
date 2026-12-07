import fs from "node:fs";
import path from "node:path";
import type { Item, PriceHistory } from "./types";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const eur = (n: number) => `${n.toFixed(2)} €`;

function card(item: Item, history: PriceHistory, images: Record<string, string>): string {
  const entries = history[item.id] ?? [];
  const last = entries[entries.length - 1];
  const img = images[item.id];
  const title = item.url.startsWith("https://")
    ? `<a href="${esc(item.url)}" rel="noopener">${esc(item.name)}</a>`
    : esc(item.name);
  const pic = img
    ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">`
    : `<div class="noimg">no image</div>`;
  const head = `<article class="card"><div class="pic">${pic}${last?.on_sale ? `<span class="badge">-${last.discount_pct}%</span>` : ""}</div>
<div class="body"><div class="shop">${esc(item.shop)}</div><h2>${title}</h2>`;
  if (!last) return `${head}<p class="muted">no data yet</p></div></article>`;

  const lowest = Math.min(...entries.map((e) => e.current_price));
  const prev = entries.length > 1 ? entries[entries.length - 2].current_price : null;
  const change =
    prev === null || prev === last.current_price
      ? ""
      : ` <small class="${last.current_price < prev ? "down" : "up"}">${last.current_price < prev ? "▼" : "▲"} ${eur(Math.abs(last.current_price - prev))}</small>`;

  return `${head}
<div class="price"><b>${eur(last.current_price)}</b>${last.original_price ? ` <s>${eur(last.original_price)}</s>` : ""}${change}</div>
<div class="meta">Lowest seen: <span${last.current_price === lowest ? ' class="best"' : ""}>${eur(lowest)}</span><br>Last change: ${esc(last.date)}</div>
</div></article>`;
}

export function writeReport(items: Item[], history: PriceHistory, images: Record<string, string>, outDir: string): void {
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Furniture Price Tracker</title>
<style>
body{font:15px system-ui,sans-serif;margin:2rem auto;max-width:1100px;padding:0 1rem;color:#222;background:#fafafa}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:1rem}
.card{background:#fff;border:1px solid #eee;border-radius:10px;overflow:hidden;display:flex;flex-direction:column}
.pic{position:relative;aspect-ratio:4/3;background:#f3f3f3;display:flex;align-items:center;justify-content:center}
.pic img{width:100%;height:100%;object-fit:contain}.noimg{color:#aaa;font-size:.85rem}
.badge{position:absolute;top:8px;right:8px;background:#e53e3e;color:#fff;border-radius:4px;padding:2px 8px;font-weight:600}
.body{padding:.8rem 1rem 1rem}.shop{font-size:.7rem;text-transform:uppercase;color:#999;letter-spacing:.05em}
h2{font-size:.95rem;margin:.25rem 0 .6rem;line-height:1.3}.price b{font-size:1.3rem}.price s{color:#999;margin-left:.3rem}
.meta{font-size:.8rem;color:#777;margin-top:.5rem}
.muted{color:#999}.down{color:#2f855a}.up{color:#e53e3e}.best{color:#2f855a;font-weight:600}a{color:#143c8a;text-decoration:none}
</style></head><body>
<h1>Furniture Price Tracker</h1>
<p class="muted">${items.length} items · updated ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC</p>
<main class="grid">
${items.map((i) => card(i, history, images)).join("\n")}
</main></body></html>
`;
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html);
}
