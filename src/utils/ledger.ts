import { z } from "zod";
const common = { id: z.string(), date: z.iso.date(), note: z.string() };
const transaction = z.object({
  ...common,
  wallet: z.string().trim().min(1),
  category: z.string(),
  amount: z.number().nonnegative(),
  type: z.enum(["Income", "Expense"]),
});
const snapshot = z.object({
  ...common,
  market: z.number(),
  change: z.number().nullable(),
});
export const ledgerSchema = z.object({
  transactions: z.array(transaction),
  snapshots: z.array(snapshot),
  years: z.record(
    z.string().regex(/^\d{4}$/),
    z.array(z.number().nullable()).length(12),
  ),
  notes: z.string(),
});
export type Ledger = z.infer<typeof ledgerSchema>;
export type Transaction = z.infer<typeof transaction>;
export type Snapshot = z.infer<typeof snapshot>;
export const emptyLedger: Ledger = {
  transactions: [],
  snapshots: [],
  years: {},
  notes: "",
};
export function signed(t: Transaction) {
  return t.type === "Income" ? t.amount : -t.amount;
}
export function timeline({ transactions, snapshots }: Ledger) {
  const stock = transactions
    .filter((t) => t.wallet.toLowerCase() === "stock")
    .sort((a, b) => a.date.localeCompare(b.date));
  let cursor = 0,
    capital = 0;
  return [...snapshots]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((s) => {
      while (cursor < stock.length && stock[cursor].date <= s.date)
        capital += signed(stock[cursor++]);
      const profit = s.market - capital;
      return {
        ...s,
        capital,
        profit,
        percent: s.market ? (100 * profit) / s.market : null,
      };
    });
}
