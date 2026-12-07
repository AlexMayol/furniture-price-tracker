import fs from "node:fs";
import path from "node:path";
import { SHOPS } from "./shops";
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

function formSection(): string {
  const repo = process.env.GITHUB_REPOSITORY ?? "AlexMayol/furniture-price-tracker";
  const shops = JSON.stringify(SHOPS).replace(/</g, "\\u003c");
  const options = Object.keys(SHOPS).map((k) => `<option value="${k}">${k}</option>`).join("");
  return `<details class="add"><summary>+ Track a new item</summary>
<form id="addForm" novalidate>
<label>Item name<input name="name" required placeholder="Armario FANDRUP"></label>
<label>Product URL<input name="url" type="url" required placeholder="https://..."></label>
<label>Shop<select name="shop">${options}</select></label>
<p id="addMsg" class="muted">Opens a pre-filled GitHub issue (GitHub account needed). A pull request is created automatically and reviewed before tracking starts.</p>
<button>Continue on GitHub</button>
</form>
<script>
const SHOPS=${shops},REPO=${JSON.stringify(repo)};
const f=document.getElementById("addForm"),msg=document.getElementById("addMsg");
const hostOk=(u,s)=>u.hostname===SHOPS[s].host||u.hostname.endsWith("."+SHOPS[s].host);
f.url.addEventListener("input",()=>{try{const u=new URL(f.url.value);const s=Object.keys(SHOPS).find(k=>hostOk(u,k));if(s)f.shop.value=s}catch{}});
f.addEventListener("submit",e=>{e.preventDefault();let u;
try{u=new URL(f.url.value.trim())}catch{msg.textContent="Enter a valid URL.";return}
if(!f.name.value.trim()){msg.textContent="Enter a name.";return}
if(u.protocol!=="https:"||!hostOk(u,f.shop.value)){msg.textContent="URL must be https and on "+SHOPS[f.shop.value].host+" (e.g. "+SHOPS[f.shop.value].example+").";return}
const q=new URLSearchParams({template:"track-item.yml","item-name":f.name.value.trim(),"item-url":u.toString(),shop:f.shop.value});
window.open("https://github.com/"+REPO+"/issues/new?"+q,"_blank","noopener")});
</script></details>`;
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
.add{margin:0 0 1.2rem;background:#fff;border:1px solid #eee;border-radius:10px;padding:.7rem 1rem}.add summary{cursor:pointer;font-weight:600;color:#143c8a}
.add form{display:grid;gap:.6rem;margin-top:.8rem;max-width:480px}.add label{display:grid;gap:.2rem;font-size:.8rem;color:#666}
.add input,.add select{font:inherit;padding:.45rem;border:1px solid #ddd;border-radius:6px}.add button{font:inherit;padding:.5rem;border:0;border-radius:6px;background:#143c8a;color:#fff;cursor:pointer}
</style></head><body>
<h1>Furniture Price Tracker</h1>
<p class="muted">${items.length} items · updated ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC</p>
${formSection()}
<main class="grid">
${items.map((i) => card(i, history, images)).join("\n")}
</main></body></html>
`;
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html);
}
