import { z } from "zod";

const id = z.string().min(1);
const common = { id, date: z.iso.date(), note: z.string() };
const oldTransaction = z.object({
  ...common,
  wallet: z.string().trim().min(1),
  category: z.string(),
  amount: z.number().nonnegative(),
  type: z.enum(["Income", "Expense"]),
});
const oldSnapshot = z.object({
  ...common,
  market: z.number(),
  change: z.number().nullable(),
});
const expenses = z.object({
  years: z.record(
    z.string().regex(/^\d{4}$/),
    z.array(z.number().nullable()).length(12),
  ),
  notes: z.string(),
});
export const legacyLedger = expenses.extend({
  transactions: z.array(oldTransaction),
  snapshots: z.array(oldSnapshot),
});
const option = z.object({
  id,
  label: z.string().trim().min(1),
  enabled: z.boolean(),
  order: z.int().nonnegative(),
});
const wallet = z.object({
  id,
  name: z.string().trim().min(1),
  openingDate: z.iso.date(),
  openingBalance: z.number(),
  targetPercent: z.number().min(0).max(100).optional(),
  archived: z.boolean(),
});
const transaction = oldTransaction
  .omit({ wallet: true, category: true })
  .extend({ walletId: id, categoryId: id.nullable() });
const snapshot = oldSnapshot.extend({
  walletId: id,
  reasonId: id.nullable(),
  change: z.number().nullable().optional(),
});
const ledgerSchema = z.object({
  defaultWalletId: id.nullable().optional(),
  wallets: z.array(wallet),
  transactions: z.array(transaction),
  snapshots: z.array(snapshot),
});
export const keyOf = (label: string) => label.trim().toLowerCase();
function unique(items: { id: string }[]) {
  return new Set(items.map((x) => x.id)).size === items.length;
}
export const financeSchema = z
  .object({
    version: z.literal(2),
    ledger: ledgerSchema,
    expenses,
    settings: z.object({
      categories: z.array(option),
      reasons: z.array(option),
    }),
  })
  .refine(({ ledger, settings }) => {
    const { wallets, transactions, snapshots } = ledger;
    const starts = new Map(wallets.map((w) => [w.id, w.openingDate]));
    const valid = (row: Transaction | Snapshot) => {
      const start = starts.get(row.walletId);
      return start !== undefined && row.date >= start;
    };
    // Legacy Excel rows carry a change field, even when its value is null.
    const closes = new Map<string, boolean>();
    for (const s of snapshots) {
      const key = s.walletId + "/" + s.date;
      const legacy = s.change !== undefined;
      if (closes.has(key) && (!legacy || !closes.get(key))) return false;
      closes.set(key, legacy);
    }
    return (
      (ledger.defaultWalletId == null ||
        wallets.some((w) => w.id === ledger.defaultWalletId && !w.archived)) &&
      unique(wallets) &&
      unique(transactions) &&
      unique(snapshots) &&
      Object.values(settings).every(
        (list) =>
          unique(list) &&
          new Set(list.map((o) => keyOf(o.label))).size === list.length,
      ) &&
      transactions.every(
        (t) =>
          valid(t) &&
          (!t.categoryId ||
            settings.categories.some((o) => o.id === t.categoryId)),
      ) &&
      snapshots.every(
        (s) =>
          valid(s) &&
          (!s.reasonId || settings.reasons.some((o) => o.id === s.reasonId)),
      )
    );
  });
export type Finance = z.infer<typeof financeSchema>;
export type Ledger = z.infer<typeof ledgerSchema>;
export type Transaction = z.infer<typeof transaction>;
export type Snapshot = z.infer<typeof snapshot>;
export type Wallet = z.infer<typeof wallet>;
export type SelectOption = z.infer<typeof option>;

function options(labels: string[], prefix: string): SelectOption[] {
  return labels.map((label, order) => ({
    id: prefix + order,
    label,
    order,
    enabled: true,
  }));
}
export function migrate(
  old: z.infer<typeof legacyLedger> = {
    transactions: [],
    snapshots: [],
    years: {},
    notes: "",
  },
  existing?: Finance["settings"],
): Finance {
  const settings = {
    categories: [...(existing?.categories ?? [])],
    reasons:
      existing?.reasons ??
      options(
        [
          "Biến động thị trường",
          "Tăng giá tài sản",
          "Giảm giá tài sản",
          "Lãi phát sinh",
          "Điều chỉnh số dư",
          "Khác",
        ],
        "reason-",
      ),
  };
  const wallets: Wallet[] = [];
  function ensureWallet(name: string, date: string) {
    let w = wallets.find((w) => w.name === name);
    if (!w) {
      w = {
        id: "wallet-" + wallets.length,
        name,
        openingBalance: 0,
        openingDate: date,
        archived: false,
      };
      wallets.push(w);
    }
    if (date < w.openingDate) w.openingDate = date;
    return w.id;
  }
  const transactions = old.transactions.map(({ wallet, category, ...t }) => {
    const label = category.trim();
    let categoryId =
      settings.categories.find((o) => keyOf(o.label) === keyOf(label))?.id ??
      null;
    if (label && !categoryId) {
      let i = settings.categories.length;
      while (settings.categories.some((o) => o.id === "category-" + i)) i++;
      categoryId = "category-" + i;
      settings.categories.push({
        id: categoryId,
        label,
        enabled: true,
        order: settings.categories.length,
      });
    }
    return { ...t, walletId: ensureWallet(wallet, t.date), categoryId };
  });
  const stock =
    wallets.find((w) => w.name === "Stock") ??
    wallets.find((w) => keyOf(w.name) === "stock");
  const snapshots = old.snapshots.map((s) => ({
    ...s,
    walletId: ensureWallet(stock?.name ?? "Stock", s.date),
    reasonId: null,
  }));
  return {
    version: 2,
    ledger: { transactions, snapshots, wallets },
    settings,
    expenses: { years: old.years, notes: old.notes },
  };
}

export function signed(t: Transaction) {
  return t.type === "Income" ? t.amount : -t.amount;
}

export function timeline(ledger: Ledger, w: Wallet) {
  const flows = new Map<string, number>([[w.openingDate, w.openingBalance]]);
  const closes = new Map<string, Snapshot[]>();
  for (const t of ledger.transactions)
    if (t.walletId === w.id)
      flows.set(t.date, (flows.get(t.date) ?? 0) + signed(t));
  for (const s of ledger.snapshots)
    if (s.walletId === w.id) {
      if (!closes.has(s.date)) closes.set(s.date, []);
      closes.get(s.date)!.push(s);
    }
  let capital = 0,
    market = 0;
  const history = [];
  const series = [];
  for (const date of [...new Set([...flows.keys(), ...closes.keys()])].sort()) {
    const flow = flows.get(date) ?? 0;
    capital += flow;
    const book = market + flow;
    const daily = closes.get(date) ?? [];
    market = daily.at(-1)?.market ?? book;
    function metrics(value: number) {
      const profit = value - capital;
      return {
        date,
        book,
        market: value,
        capital,
        profit,
        percent: value ? (100 * profit) / value : null,
        delta: value - book,
      };
    }
    for (const s of daily) history.push({ ...s, ...metrics(s.market) });
    series.push(metrics(market));
  }
  return { series, history };
}
export type Point = ReturnType<typeof timeline>["series"][number];
