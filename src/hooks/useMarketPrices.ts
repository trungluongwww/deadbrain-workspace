import { useEffect, useState, type RefObject } from "react";
import { loadPrices } from "@/repositories/marketRepository";
import type { Prices, Watchlist } from "@/utils/markets";

type Snapshot = { id: string; prices: Prices; failed: boolean };
type Listener = (prices?: Prices) => void;

// All visible watchlists on this page share a single request and timer.
const visible = new Map<string, Listener>();
let timer: number | undefined;
let request: AbortController | undefined;

function schedule() {
  window.clearTimeout(timer);
  request?.abort();
  if (!document.hidden && visible.size) timer = window.setTimeout(refresh, 100);
}

async function refresh() {
  if (document.hidden || !visible.size) return;
  request = new AbortController();
  const { signal } = request;
  let delay = 60_000;
  let prices: Prices | undefined;
  try {
    const result = await loadPrices([...visible.keys()], signal);
    prices = result.prices;
    delay = result.refreshAfterMs;
  } catch {
    // Each watchlist keeps its last prices until the next successful response.
  }
  if (signal.aborted) return;
  for (const notify of visible.values()) notify(prices);
  timer = window.setTimeout(refresh, delay);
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
        if (visible.get(id) === notify) return;
        if (!visible.size)
          document.addEventListener("visibilitychange", schedule);
        visible.set(id, notify);
      } else {
        if (visible.get(id) !== notify) return;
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
