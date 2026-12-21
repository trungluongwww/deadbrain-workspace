import type {
  SearchResult,
  Prices,
  Watchlists,
  MarketHistory,
} from "@/utils/markets";
const api = "/api/markets";
async function read<T>(query: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(api + query, { signal });
  if (!response.ok) throw Error();
  return response.json();
}
export const loadLists = (signal: AbortSignal) => read<Watchlists>("", signal);
export function loadHistory(
  symbol: string,
  signal: AbortSignal,
  before?: string,
) {
  const params = new URLSearchParams({ symbol });
  if (before) params.set("before", before);
  return read<MarketHistory>("/chart?" + params, signal);
}
export const searchMarkets = (q: string, signal: AbortSignal) =>
  read<SearchResult[]>("?q=" + encodeURIComponent(q), signal);
export async function loadPrices(ids: string[], signal: AbortSignal) {
  const params = new URLSearchParams();
  for (const id of ids) params.append("list", id);
  const response = await fetch(api + "?" + params, {
    signal,
  });
  if (!response.ok) throw Error();
  const delay = Number(response.headers.get("X-Refresh-After-Ms"));
  return {
    prices: (await response.json()) as Prices,
    refreshAfterMs: Number.isFinite(delay) && delay >= 1000 ? delay : 30_000,
  };
}
export async function saveLists(data: Watchlists) {
  const response = await fetch(api, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.status === 409) return false;
  if (!response.ok) throw Error();
  return true;
}
