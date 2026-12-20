import type { SearchResult, Prices, Watchlists } from "@/utils/markets";
const api = "/api/markets";
async function read<T>(query: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(api + query, { signal });
  if (!response.ok) throw Error();
  return response.json();
}
export const loadLists = (signal: AbortSignal) => read<Watchlists>("", signal);
export const searchMarkets = (q: string, signal: AbortSignal) =>
  read<SearchResult[]>("?q=" + encodeURIComponent(q), signal);
export const loadPrices = (id: string, signal: AbortSignal) =>
  read<Prices>("?list=" + encodeURIComponent(id), signal);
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
