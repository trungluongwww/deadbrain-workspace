import test from "node:test";
import assert from "node:assert/strict";
import { migrate, timeline, financeSchema } from "../src/utils/ledger.ts";

const date = (d) => "2026-12-0" + d;
function fixture() {
  const f = migrate();
  const wallet = {
    id: "a",
    name: "Quỹ",
    openingBalance: 10000000,
    openingDate: date(1),
    archived: false,
  };
  f.ledger.wallets.push(wallet, {
    ...wallet,
    id: "b",
    name: "Tiền mặt",
    archived: true,
  });
  f.ledger.transactions = [
    {
      id: "t1",
      walletId: "a",
      type: "Expense",
      categoryId: null,
      date: date(4),
      amount: 1000000,
      note: "",
    },
    {
      id: "t2",
      walletId: "a",
      type: "Income",
      categoryId: null,
      date: date(2),
      amount: 2000000,
      note: "",
    },
  ];
  f.ledger.snapshots = [
    {
      id: "s1",
      walletId: "a",
      date: date(3),
      market: 12500000,
      reasonId: null,
      note: "",
    },
    {
      id: "s2",
      walletId: "a",
      date: date(5),
      market: 11300000,
      reasonId: null,
      note: "",
    },
  ];
  return f;
}
test("Số dư từng ví, vốn, lãi và biến động độc lập với chi phí", () => {
  const f = fixture();
  f.expenses.years["2026"] = Array(12).fill(100);
  const { ledger } = financeSchema.parse(f);
  const { series, history } = timeline(ledger, ledger.wallets[0]);
  assert.deepEqual(
    series.map((p) => p.market),
    [10000000, 12000000, 12500000, 11500000, 11300000],
  );
  assert.deepEqual(
    history.map((p) => p.delta),
    [500000, -200000],
  );
  assert.equal(series.at(-1).profit, 300000);
  assert.equal(series.at(-1).capital, 11000000);
  assert.equal(
    timeline(ledger, ledger.wallets[1]).series.at(-1).market,
    10000000,
  );
});
test("Giao dịch cùng ngày không cộng hai lần, sửa hoặc xóa mốc cũ", () => {
  const { ledger } = fixture();
  ledger.transactions[1].date = date(3);
  const calc = () => timeline(ledger, ledger.wallets[0]);
  assert.equal(calc().history[0].delta, 500000);
  ledger.transactions[1].amount = 3000000;
  assert.equal(calc().history[0].market, 12500000);
  assert.equal(calc().history[0].delta, -500000);
  ledger.snapshots.shift();
  assert.equal(calc().history[0].book, 12000000);
  ledger.snapshots[0].market = 0;
  assert.equal(calc().history[0].percent, null);
});
test("Dữ liệu cũ và Excel giữ chi phí, danh mục, các mốc trùng ngày và Change", () => {
  const old = {
    years: { 2026: Array(12).fill(null) },
    notes: "ghi chú",
    transactions: [
      {
        id: "1",
        date: date(2),
        wallet: "Stock",
        category: "Quỹ",
        amount: 100,
        type: "Income",
        note: "",
      },
    ],
    snapshots: [200, 300].map((market, i) => ({
      id: "s" + i,
      date: date(1),
      market,
      change: 5,
      note: "",
    })),
  };
  const f = financeSchema.parse(migrate(old));
  assert.deepEqual(migrate(old, f.settings), f);
  assert.equal(f.settings.categories.length, 1);
  assert.equal(f.expenses.notes, old.notes);
  assert.deepEqual(f.expenses.years, old.years);
  const { history, series } = timeline(f.ledger, f.ledger.wallets[0]);
  assert.deepEqual(
    history.map((s) => s.change),
    [5, 5],
  );
  assert.equal(series.at(-1).market, 400);
  assert.equal(migrate({ ...old, transactions: [] }).ledger.wallets.length, 1);
  assert.deepEqual(migrate().ledger.wallets, []);
});
test("Chặn tham chiếu sai, ngày trước khi mở ví và tên lựa chọn trùng", () => {
  const f = fixture();
  f.ledger.transactions[0].walletId = "missing";
  assert.equal(financeSchema.safeParse(f).success, false);
  f.ledger.transactions[0].walletId = "a";
  f.ledger.transactions[0].date = "2025-01-01";
  assert.equal(financeSchema.safeParse(f).success, false);
  f.ledger.transactions[0].date = date(1);
  f.settings.reasons.push({ ...f.settings.reasons[0], id: "duplicate" });
  assert.equal(financeSchema.safeParse(f).success, false);
});
test("Không ghi hai số dư mới cùng ngày cho cùng ví", () => {
  const f = fixture();
  const rows = f.ledger.snapshots;
  rows.push({ ...rows[0], id: "second" });
  assert.equal(financeSchema.safeParse(f).success, false);
  rows[2].walletId = "b";
  assert.equal(financeSchema.safeParse(f).success, true);
});
test("Ví mặc định có thể đổi, bỏ chọn và chỉ tham chiếu ví đang hoạt động", () => {
  const f = fixture();
  assert.equal(financeSchema.safeParse(f).success, true);
  f.ledger.defaultWalletId = "a";
  assert.equal(
    financeSchema.parse(JSON.parse(JSON.stringify(f))).ledger.defaultWalletId,
    "a",
  );
  f.ledger.defaultWalletId = "missing";
  assert.equal(financeSchema.safeParse(f).success, false);
  f.ledger.defaultWalletId = "b";
  assert.equal(financeSchema.safeParse(f).success, false);
  f.ledger.wallets[1].archived = false;
  assert.equal(financeSchema.parse(f).ledger.defaultWalletId, "b");
  f.ledger.defaultWalletId = null;
  assert.equal(financeSchema.safeParse(f).success, true);
});

test("Wallet allocation targets are optional and bounded percentages", () => {
  const f = fixture();
  const wallet = f.ledger.wallets[0];
  for (const target of [undefined, 0, 70.5, 100]) {
    wallet.targetPercent = target;
    assert.equal(
      financeSchema.parse(f).ledger.wallets[0].targetPercent,
      target,
    );
  }
  for (const target of [-1, 101]) {
    wallet.targetPercent = target;
    assert.equal(financeSchema.safeParse(f).success, false);
  }
});
