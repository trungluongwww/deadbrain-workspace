import type { Quote, Prices } from "@/utils/markets";
import { z } from "zod";

export const assetType = z.enum([
  "INDEX",
  "CRYPTOCURRENCY",
  "EQUITY",
  "CURRENCY",
  "FUTURE",
  "ETF",
]);
const series = z.array(z.number().nullable()).optional();
const resultSchema = z.object({
  meta: z
    .object({
      instrumentType: assetType.or(z.literal("ALTSYMBOL")),
      marketState: z.string().nullish(),
      isCMEFuture: z.boolean().optional(),
      currency: z.string().optional(),
      priceHint: z.number().int().min(0).max(12).optional(),
      regularMarketPrice: z.number(),
      regularMarketTime: z.number().positive(),
      chartPreviousClose: z.number().nullish(),
      regularMarketDayHigh: z.number().nullish(),
      regularMarketDayLow: z.number().nullish(),
      regularMarketVolume: z.number().nullish(),
      currentTradingPeriod: z
        .object({ regular: z.object({ start: z.number(), end: z.number() }) })
        .nullish()
        .catch(undefined),
    })
    .refine(
      (meta) =>
        meta.instrumentType !== "ALTSYMBOL" || meta.isCMEFuture === true,
    ),
  indicators: z.object({
    quote: z.array(
      z.object({ open: series, high: series, low: series, volume: series }),
    ),
  }),
});
type Meta = z.infer<typeof resultSchema>["meta"];

function marketStatus(meta: Meta, now: number): Quote["status"] {
  if (meta.marketState === "REGULAR") return "open";
  if (
    ["CLOSED", "PRE", "PREPRE", "POST", "POSTPOST"].includes(
      meta.marketState ?? "",
    )
  )
    return "closed";
  if (meta.instrumentType === "CRYPTOCURRENCY") return "open";
  const session = meta.currentTradingPeriod?.regular;
  if (!session || session.start >= session.end) return "unknown";
  if (now < session.start || now >= session.end) return "closed";
  // Yahoo may return a full-day window for futures even on non-trading days.
  if (
    meta.regularMarketTime < session.start &&
    now - meta.regularMarketTime > 3600
  )
    return "unknown";
  return "open";
}

export function readQuote(result: unknown) {
  const { meta, indicators } = resultSchema.parse(result);
  const day = indicators.quote[0];
  const price = meta.regularMarketPrice;
  const previous = meta.chartPreviousClose;
  const change = previous == null ? null : price - previous;
  const quote: Quote = {
    status: marketStatus(meta, Date.now() / 1000),
    currency: meta.currency,
    decimals: meta.priceHint,
    price,
    time: meta.regularMarketTime * 1000,
    change,
    percent: previous && change != null ? (change / previous) * 100 : null,
    open: day?.open?.at(-1) ?? null,
    high: meta.regularMarketDayHigh ?? day?.high?.at(-1) ?? null,
    low: meta.regularMarketDayLow ?? day?.low?.at(-1) ?? null,
    volume: (meta.regularMarketVolume ?? day?.volume?.at(-1)) || null,
  };
  return {
    quote,
    session:
      meta.instrumentType === "CRYPTOCURRENCY"
        ? undefined
        : meta.currentTradingPeriod?.regular,
  };
}

let backoff = 0;
export async function yahoo(path: string) {
  if (Date.now() < backoff) throw Error();
  const response = await fetch("https://query1.finance.yahoo.com/" + path, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (response.status === 429) backoff = Date.now() + 120000;
  if (!response.ok) throw Error();
  return response.json();
}

type Entry = Prices[string] & { expires: number };
const minute = 60_000;
function refreshAt(
  { quote, session }: ReturnType<typeof readQuote>,
  started: number,
  now: number,
) {
  const start = session && session.start * 1000;
  const end = session && session.end * 1000;
  // Allow delayed closing prices to settle before slowing down.
  const justClosed = end != null && now >= end && now < end + 15 * minute;
  let interval = minute;
  if (quote.status === "open") interval = 15_000;
  if (quote.status === "closed" && !justClosed) interval = 10 * minute;
  let expires = started + interval;
  if (start != null && start > now) expires = Math.min(expires, start);
  if (end != null && end > now) expires = Math.min(expires, end);
  return expires;
}
const cache = new Map<string, Entry>();
const pending = new Map<string, Promise<Entry>>();
// Share the four provider request slots across all visible watchlists.
let available = 4;
const waiting: Array<() => void> = [];
async function limitedUpdate(symbol: string, started: number, last?: Entry) {
  if (available > 0) available--;
  else await new Promise<void>((resolve) => waiting.push(resolve));
  try {
    return await update(symbol, started, last);
  } finally {
    const resume = waiting.shift();
    if (resume) resume();
    else available++;
  }
}
async function update(
  symbol: string,
  started: number,
  last?: Entry,
): Promise<Entry> {
  try {
    // chartPreviousClose refers to the start of the requested range.
    const data = await yahoo(
      "v8/finance/chart/" +
        encodeURIComponent(symbol) +
        "?interval=1d&range=1d",
    );
    const result = readQuote(data.chart.result[0]);
    return {
      quote: result.quote,
      stale: false,
      expires: refreshAt(result, started, Date.now()),
    };
  } catch {
    return {
      quote: last?.quote,
      stale: true,
      expires: Math.max(backoff, Date.now() + minute),
    };
  }
}
function getPrice(symbol: string, started: number) {
  const last = cache.get(symbol);
  if (last && last.expires > Date.now()) return last;
  const existing = pending.get(symbol);
  if (existing) return existing;
  const request = limitedUpdate(symbol, started, last).then((entry) => {
    if (cache.size >= 500) cache.delete(cache.keys().next().value!);
    cache.set(symbol, entry);
    pending.delete(symbol);
    return entry;
  });
  pending.set(symbol, request);
  return request;
}
export async function getPrices(symbols: string[]) {
  // Align cache expiry for symbols fetched together so one timer covers the list.
  const started = Date.now();
  let next = started + 10 * minute;
  const prices: Prices = {};
  const queue = symbols.values();
  async function worker() {
    for (const symbol of queue) {
      const { quote, stale, expires } = await getPrice(symbol, started);
      next = Math.min(next, expires);
      prices[symbol] = { quote, stale };
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return {
    prices,
    refreshAfterMs: Math.max(1000, Math.max(next, backoff) - Date.now()),
  };
}
