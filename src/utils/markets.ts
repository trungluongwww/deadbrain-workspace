import { z } from "zod";

export const symbolSchema = z
  .string()
  .regex(/^\^?[A-Z0-9][A-Z0-9.&-]{0,29}(?:=[FX])?$/);
const instrument = z.object({
  symbol: symbolSchema,
  name: z.string().trim().min(1).max(120),
});
export type Instrument = z.infer<typeof instrument>;
export type SearchResult = Instrument & { type: string };
const list = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  name: z.string().trim().min(1).max(48),
  items: z
    .array(instrument)
    .max(50)
    .refine(
      (items) => new Set(items.map((i) => i.symbol)).size === items.length,
    ),
});
export const watchlists = z.object({
  revision: z.number().int().nonnegative(),
  lists: z
    .array(list)
    .max(100)
    .refine(
      (lists) =>
        new Set(lists.map((l) => l.id)).size === lists.length &&
        new Set(lists.map((l) => l.name.toLowerCase())).size === lists.length,
    ),
});
export type Watchlists = z.infer<typeof watchlists>;
export type Watchlist = Watchlists["lists"][number];

export const indices = [
  ["^VNINDEX.VN", "VN-Index", "VNI", "vn"],
  ["^STI", "STI Index", "STI", "sg"],
  ["^KS11", "KOSPI", "KS11", "kr"],
  ["^HSI", "Hang Seng", "HK50", "hk"],
  ["^N225", "Nikkei 225", "JP225", "jp"],
  ["^IBEX", "IBEX 35", "ES35", "es"],
  ["^FCHI", "CAC 40", "FCHI", "fr"],
  ["^FTSE", "FTSE 100", "UK100", "gb"],
  ["^GDAXIP", "DAX Price", "GDAXIP", "de"],
  ["SX7P.Z", "STOXX 600 Banks PR", "SX7P", "eu"],
  ["^DJI", "Dow Jones", "DJI", "us"],
  ["^GSPC", "S&P 500", "US500", "us"],
  ["^IXIC", "Nasdaq Composite", "IXIC", "us"],
  ["^NDX", "Nasdaq 100", "NDX", "us"],
  ["^BKX", "KBW Bank", "BKX", "us"],
  ["^RUT", "Russell 2000", "RUT", "us"],
  ["^VIX", "CBOE Volatility", "VIX", "us"],
  ["^GDAXI", "DAX", "GDAXI", "de"],
].map(([symbol, name, alias, country]) => ({ symbol, name, alias, country }));

// The bundled flags come from flagcdn.com/w80. Reuse them for currency pairs.
const indexCountries = new Map(indices.map((i) => [i.symbol, i.country]));
const localFlags = new Set(indexCountries.values());
function flag(code: string) {
  return localFlags.has(code)
    ? `/flags/${code}.png`
    : `https://flagcdn.com/w80/${code}.png`;
}

export function marketImages(symbol: string) {
  const country = indexCountries.get(symbol);
  if (country) return [flag(country)];
  if (symbol.startsWith("^") || symbol.endsWith("=F")) return [];
  if (symbol.endsWith("=X")) {
    // Yahoo also uses three-letter quotes like JPY=X for USD/JPY.
    const pair = /^(?:([A-Z]{3}))?([A-Z]{3})=X$/.exec(symbol);
    if (!pair) return [];
    const currencies = [pair[1] ?? "USD", pair[2]];
    if (currencies.some((c) => c.startsWith("X"))) return [];
    return currencies.map((c) =>
      flag(c === "CNH" ? "cn" : c.slice(0, 2).toLowerCase()),
    );
  }
  if (symbol.endsWith(".VN"))
    return [
      `https://finance.vietstock.vn/image/${encodeURIComponent(symbol.slice(0, -3))}`,
    ];
  const ticker = symbol.replace(/-(USD|EUR|GBP|JPY|CAD|AUD|BTC|ETH)$/, "USD");
  return [
    `https://images.financialmodelingprep.com/symbol/${encodeURIComponent(ticker)}.png`,
  ];
}

export const initialLists: Watchlist[] = [
  {
    id: "global",
    name: "Global",
    items: indices.slice(0, 15).map(({ symbol, name }) => ({ symbol, name })),
  },
];

export type Quote = {
  status: "open" | "closed" | "unknown";
  currency?: string;
  decimals?: number;
  price: number;
  time: number;
  change: number | null;
  percent: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  volume: number | null;
};
export type Prices = Record<string, { quote?: Quote; stale: boolean }>;

export type Candle = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
};
export type MarketHistory = {
  candles: Candle[];
  currency?: string;
  decimals?: number;
};

export function weeklyCandles(days: Candle[]) {
  const weeks: Candle[] = [];
  for (const day of days) {
    // Dates already represent exchange-local days. Use UTC for calendar math.
    const date = new Date(day.time);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    const time = date.toISOString().slice(0, 10);
    const week = weeks.at(-1);
    if (week?.time !== time) {
      weeks.push({ ...day, time });
      continue;
    }
    week.high = Math.max(week.high, day.high);
    week.low = Math.min(week.low, day.low);
    week.close = day.close;
    week.volume =
      week.volume == null || day.volume == null
        ? null
        : week.volume + day.volume;
  }
  return weeks;
}
