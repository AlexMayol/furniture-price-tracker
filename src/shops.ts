// Single source of truth for supported shops. Keep in sync with the `adapters` map in
// src/scraper.ts and the description in .github/ISSUE_TEMPLATE/track-item.yml.
export const SHOPS = {
  jysk: { host: "jysk.es", example: "https://jysk.es/almacenaje/..." },
  ikea: { host: "ikea.com", example: "https://www.ikea.com/es/es/p/..." },
} as const;

export type Shop = keyof typeof SHOPS;

export const hostMatchesShop = (url: URL, shop: Shop): boolean =>
  url.hostname === SHOPS[shop].host || url.hostname.endsWith(`.${SHOPS[shop].host}`);
