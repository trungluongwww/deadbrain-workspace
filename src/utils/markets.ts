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
  ["^VNINDEX.VN", "VN-Index", "VNI"],
  ["^STI", "STI Index", "STI"],
  ["^KS11", "KOSPI", "KS11"],
  ["^HSI", "Hang Seng", "HK50"],
  ["^N225", "Nikkei 225", "JP225"],
  ["^IBEX", "IBEX 35", "ES35"],
  ["^FCHI", "CAC 40", "FCHI"],
  ["^FTSE", "FTSE 100", "UK100"],
  ["^GDAXIP", "DAX Price", "GDAXIP"],
  ["SX7P.Z", "STOXX 600 Banks PR", "SX7P"],
  ["^DJI", "Dow Jones", "DJI"],
  ["^GSPC", "S&P 500", "US500"],
  ["^IXIC", "Nasdaq Composite", "IXIC"],
  ["^NDX", "Nasdaq 100", "NDX"],
  ["^BKX", "KBW Bank", "BKX"],
  ["^RUT", "Russell 2000", "RUT"],
  ["^VIX", "CBOE Volatility", "VIX"],
  ["^GDAXI", "DAX", "GDAXI"],
].map(([symbol, name, alias]) => ({ symbol, name, alias }));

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
