import { useEffect, useState, type RefObject } from "react";
import { loadPrices } from "@/repositories/marketRepository";
import type { Prices, Watchlist } from "@/utils/markets";

type Snapshot = { id: string; prices: Prices; failed: boolean };
type Listener = (prices?: Prices) => void;

// All visible watchlists on this page share a single request and timer.
type Subscription = { symbols: string; notify: Listener };
const visible = new Map<string, Subscription>();
let last:
  { lists: Map<string, string>; prices?: Prices; expires: number } | undefined;
let timer: number | undefined;
let request:
  { lists: Map<string, string>; controller: AbortController } | undefined;

function schedule() {
  window.clearTimeout(timer);
  // Let all observers and view switches settle before changing the request.
  timer = window.setTimeout(refresh, 100);
}

async function refresh() {
  const active = !document.hidden && visible.size > 0;
  if (request) {
    if (
      active &&
      [...visible].some(([id, list]) => request?.lists.get(id) === list.symbols)
    )
      return;
    request.controller.abort();
    request = undefined;
  }
  if (!active) return;
  if (
    last &&
    last.expires > Date.now() &&
    [...visible].every(([id, list]) => last?.lists.get(id) === list.symbols)
  ) {
    timer = window.setTimeout(refresh, last.expires - Date.now());
    return;
  }
  const lists = new Map([...visible].map(([id, list]) => [id, list.symbols]));
  const controller = new AbortController();
  request = { lists, controller };
  const { signal } = controller;
  let delay = 60_000;
  let prices: Prices | undefined;
  try {
    const result = await loadPrices([...lists.keys()], signal);
    prices = result.prices;
    delay = result.refreshAfterMs;
  } catch {
    // Each watchlist keeps its last prices until the next successful response.
  }
  if (signal.aborted) return;
  request = undefined;
  last = { lists, prices, expires: Date.now() + delay };
  for (const [id, list] of visible) {
    if (lists.get(id) === list.symbols) list.notify(prices);
  }
  schedule();
}

export function useMarketPrices(
  list: Watchlist,
  card?: RefObject<HTMLDivElement | null>,
) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const id = list.id;
  const symbols = list.items.map((i) => i.symbol).join(",");
  useEffect(() => {
    if (!id || !symbols) return;
    const notify: Listener = (prices) => {
      if (prices) setSnapshot({ id, prices, failed: false });
      else
        setSnapshot((old) => ({
          id,
          prices: old?.id === id ? old.prices : {},
          failed: true,
        }));
    };
    function show(active: boolean) {
      if (active) {
        if (visible.get(id)?.notify === notify) return;
        if (!visible.size)
          document.addEventListener("visibilitychange", schedule);
        visible.set(id, { symbols, notify });
        if (last && last.expires > Date.now() && last.lists.get(id) === symbols)
          notify(last.prices);
      } else {
        if (visible.get(id)?.notify !== notify) return;
        visible.delete(id);
        if (!visible.size)
          document.removeEventListener("visibilitychange", schedule);
      }
      schedule();
    }
    let observer: IntersectionObserver | undefined;
    if (card?.current && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(([entry]) =>
        show(entry.isIntersecting),
      );
      observer.observe(card.current);
    } else show(true);
    return () => {
      observer?.takeRecords();
      observer?.disconnect();
      show(false);
    };
  }, [id, symbols, card]);
  return snapshot?.id === id ? snapshot : undefined;
}
