import type { Quote, Prices, MarketHistory, Candle } from "@/utils/markets";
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
export async function yahoo(path: string, allowMissing = false) {
  if (Date.now() < backoff) throw Error();
  const response = await fetch("https://query1.finance.yahoo.com/" + path, {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (response.status === 429) backoff = Date.now() + 120000;
  if (allowMissing && response.status === 404) return null;
  if (allowMissing && (response.status === 400 || response.status === 422)) {
    const body = await response.json();
    if (body.chart?.error?.description?.startsWith("Data doesn't exist"))
      return null;
  }
  if (!response.ok) throw Error();
  return response.json();
}

const historySchema = z.object({
  meta: z.object({
    exchangeTimezoneName: z.string(),
    currency: z.string().optional(),
    priceHint: z.number().int().min(0).max(12).optional(),
  }),
  timestamp: z.array(z.number()).nullish(),
  indicators: z.object({
    quote: z.array(
      z.object({
        open: series,
        high: series,
        low: series,
        close: series,
        volume: series,
      }),
    ),
  }),
});

export async function getMarketHistory(
  symbol: string,
  before?: string,
): Promise<MarketHistory> {
  let range = "range=2y";
  if (before) {
    // Overlap the boundary to cover exchanges on either side of UTC.
    const end = Date.parse(before) / 1000;
    range = `period1=${end - 366 * 86400}&period2=${end + 86400}`;
  }
  const data = await yahoo(
    "v8/finance/chart/" + encodeURIComponent(symbol) + "?interval=1d&" + range,
    true,
  );
  const result = data?.chart.result?.[0];
  if (!result) return { candles: [] };
  const { meta, timestamp, indicators } = historySchema.parse(result);
  const date = new Intl.DateTimeFormat("sv-SE", {
    timeZone: meta.exchangeTimezoneName,
  });
  const quote = indicators.quote[0];
  const candles: Candle[] = [];
  for (const [i, seconds] of (timestamp ?? []).entries()) {
    const open = quote?.open?.[i],
      high = quote?.high?.[i],
      low = quote?.low?.[i],
      close = quote?.close?.[i];
    if (open == null || high == null || low == null || close == null) continue;
    const time = date.format(seconds * 1000);
    if (before && time >= before) continue;
    if (candles.at(-1)?.time === time) candles.pop();
    candles.push({
      time,
      open,
      high,
      low,
      close,
      volume: quote.volume?.[i] ?? null,
    });
  }
  return { candles, currency: meta.currency, decimals: meta.priceHint };
}

type Entry = Prices[string] & { started: number; expires: number };
const minute = 60_000;
function activeInterval(entries: Iterable<Entry | undefined>) {
  let active = 0;
  for (const entry of entries) {
    if (entry?.quote?.status === "open" && !entry.stale) active++;
  }
  if (active <= 5) return 5_000;
  if (active <= 10) return 10_000;
  if (active <= 20) return 15_000;
  return 30_000;
}
function dueAt(entry: Entry, interval: number) {
  if (entry.stale || entry.quote?.status !== "open") return entry.expires;
  return Math.min(entry.expires, entry.started + interval);
}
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
      started,
      quote: result.quote,
      stale: false,
      expires: refreshAt(result, started, Date.now()),
    };
  } catch {
    return {
      started,
      quote: last?.quote,
      stale: true,
      expires: Math.max(backoff, Date.now() + minute),
    };
  }
}
function getPrice(symbol: string, started: number, interval: number) {
  const last = cache.get(symbol);
  if (last && dueAt(last, interval) > started) return last;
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
  // Use one clock for every visible list, even when responses arrive in batches.
  const started = Date.now();
  let next = started + 10 * minute;
  const prices: Prices = {};
  const unique = [...new Set(symbols)];
  const interval = activeInterval(unique.map((symbol) => cache.get(symbol)));
  const entries: Entry[] = [];
  const queue = unique.values();
  async function worker() {
    for (const symbol of queue) {
      const entry = await getPrice(symbol, started, interval);
      entries.push(entry);
      const { quote, stale } = entry;
      prices[symbol] = { quote, stale };
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  // Recount after fetching because symbols may have opened or closed.
  const nextInterval = activeInterval(entries);
  for (const entry of entries)
    next = Math.min(next, dueAt(entry, nextInterval));
  return {
    prices,
    refreshAfterMs: Math.max(1000, Math.max(next, backoff) - Date.now()),
  };
}
