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
        .optional(),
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
export function readQuote(result: unknown) {
  const { meta, indicators } = resultSchema.parse(result);
  const day = indicators.quote[0];
  const price = meta.regularMarketPrice;
  const previous = meta.chartPreviousClose;
  const change = previous == null ? null : price - previous;
  const quote: Quote = {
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
const cache = new Map<string, Entry>();
const pending = new Map<string, Promise<Entry>>();
// Share the four provider request slots across all visible watchlists.
let available = 4;
const waiting: Array<() => void> = [];
async function limitedUpdate(symbol: string, last?: Entry) {
  if (available > 0) available--;
  else await new Promise<void>((resolve) => waiting.push(resolve));
  try {
    return await update(symbol, last);
  } finally {
    const resume = waiting.shift();
    if (resume) resume();
    else available++;
  }
}
async function update(symbol: string, last?: Entry): Promise<Entry> {
  try {
    // chartPreviousClose refers to the start of the requested range.
    const data = await yahoo(
      "v8/finance/chart/" +
        encodeURIComponent(symbol) +
        "?interval=1d&range=1d",
    );
    const { quote, session } = readQuote(data.chart.result[0]);
    const now = Date.now();
    const closed =
      session &&
      (now < session.start * 1000 || now > session.end * 1000 + 900000);
    return { quote, stale: false, expires: now + (closed ? 300000 : 30000) };
  } catch {
    return { quote: last?.quote, stale: true, expires: Date.now() + 60000 };
  }
}
function getPrice(symbol: string) {
  const last = cache.get(symbol);
  if (last && last.expires > Date.now()) return last;
  const existing = pending.get(symbol);
  if (existing) return existing;
  const request = limitedUpdate(symbol, last).then((entry) => {
    if (cache.size >= 500) cache.delete(cache.keys().next().value!);
    cache.set(symbol, entry);
    pending.delete(symbol);
    return entry;
  });
  pending.set(symbol, request);
  return request;
}
export async function getPrices(symbols: string[]) {
  const prices: Prices = {};
  const queue = symbols.values();
  async function worker() {
    for (const symbol of queue) {
      const { quote, stale } = await getPrice(symbol);
      prices[symbol] = { quote, stale };
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return prices;
}
