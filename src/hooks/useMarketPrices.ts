import { useEffect, useState, type RefObject } from "react";
import { loadPrices } from "@/repositories/marketRepository";
import type { Prices, Watchlist } from "@/utils/markets";

export function useMarketPrices(
  list: Watchlist,
  card?: RefObject<HTMLDivElement | null>,
) {
  const [snapshot, setSnapshot] = useState<{
    id: string;
    prices: Prices;
    failed: boolean;
  }>();
  const id = list.id;
  const symbols = list.items.map((i) => i.symbol).join(",");
  useEffect(() => {
    if (!id || !symbols) return;
    let timer: number;
    let request: AbortController | undefined;
    let visible = true;
    function stop() {
      window.clearTimeout(timer);
      request?.abort();
    }
    async function refresh() {
      stop();
      if (document.hidden || !visible) return;
      request = new AbortController();
      const { signal } = request;
      let delay = 60_000;
      try {
        const { prices, refreshAfterMs } = await loadPrices(id, signal);
        delay = refreshAfterMs;
        if (!signal.aborted) setSnapshot({ id, prices, failed: false });
      } catch {
        if (!signal.aborted)
          setSnapshot((old) => ({
            id,
            prices: old?.id === id ? old.prices : {},
            failed: true,
          }));
      } finally {
        if (!signal.aborted) timer = window.setTimeout(refresh, delay);
      }
    }
    document.addEventListener("visibilitychange", refresh);
    let observer: IntersectionObserver | undefined;
    if (card?.current && typeof IntersectionObserver !== "undefined") {
      visible = false;
      observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        refresh();
      });
      observer.observe(card.current);
    } else refresh();
    return () => {
      observer?.disconnect();
      stop();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [id, symbols, card]);
  return snapshot?.id === id ? snapshot : undefined;
}
