import { Check, Plus } from "lucide-react";
import { useState, type RefObject } from "react";
import type { Ledger, Snapshot, Transaction } from "@/utils/ledger";
import { randomId } from "@/utils/randomId";
import { day } from "@/utils/workspace";
import { when } from "./format";
import Money from "./Money";
import styles from "../index.module.css";

const wallets = [
  "Stock",
  "Bank",
  "Cash",
  "Spending wallet",
  "Saving wallet",
  "Crypto Wallet",
];
type Props = {
  ledger: Ledger;
  save: (ledger: Ledger) => void;
  tx: boolean;
  wallet: string;
  used: string[];
  editing?: Snapshot | Transaction;
  editor: RefObject<HTMLFormElement | null>;
  reset: () => void;
  cancel: () => void;
};
export default function EntryForm({
  ledger,
  save,
  tx,
  wallet,
  used,
  editing,
  editor,
  reset,
  cancel,
}: Props) {
  const [lastWallet, setLastWallet] = useState("Stock");
  const trade = editing && "wallet" in editing ? editing : undefined;
  const snap = editing && "market" in editing ? editing : undefined;
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const get = (name: string) => String(fields.get(name) ?? "").trim();
    const money = (name: string) => Number(get(name).replaceAll(".", ""));
    const common = {
      // HTTP on note.local may not expose randomUUID.
      id: editing?.id ?? crypto.randomUUID?.() ?? randomId(),
      date: get("date"),
      note: get("note"),
    };
    if (tx) {
      const item: Transaction = {
        ...common,
        wallet: get("wallet"),
        category: get("category"),
        type: get("type") === "Income" ? "Income" : "Expense",
        amount: money("amount"),
      };
      if (!item.wallet || item.amount < 0) {
        alert("Nhập ví và số tiền dương. Chọn Chi để ghi tiền ra.");
        return;
      }
      setLastWallet(item.wallet);
      save({
        ...ledger,
        transactions: trade
          ? ledger.transactions.map((t) => (t.id === item.id ? item : t))
          : [...ledger.transactions, item],
      });
    } else {
      const item = {
        ...common,
        market: money("market"),
        change: get("change") ? money("change") : null,
      };
      save({
        ...ledger,
        snapshots: snap
          ? ledger.snapshots.map((s) => (s.id === item.id ? item : s))
          : [...ledger.snapshots, item],
      });
    }
    reset();
    e.currentTarget.reset();
    setVersion((n) => n + 1);
  }
  const [version, setVersion] = useState(0);
  return (
    <form
      key={editing?.id ?? version}
      ref={editor}
      className={styles.editor}
      onSubmit={submit}
    >
      <h2>
        {editing ? "Sửa" : tx ? "Thêm" : "Ghi"} {tx ? "giao dịch" : "snapshot"}
      </h2>
      <div className={styles.fields}>
        <label>
          Ngày
          <input
            type="date"
            name="date"
            required
            max="9999-12-31"
            defaultValue={editing?.date ?? day()}
          />
        </label>
        {tx && (
          <>
            <label>
              Ví
              <input
                list="wallets"
                name="wallet"
                required
                defaultValue={trade?.wallet ?? (wallet || lastWallet)}
              />
              <datalist id="wallets">
                {[...new Set([...wallets, ...used])].map((w) => (
                  <option key={w}>{w}</option>
                ))}
              </datalist>
            </label>
            <label>
              Loại
              <select name="type" defaultValue={trade?.type}>
                <option value="Income">Thu (+)</option>
                <option value="Expense">Chi (−)</option>
              </select>
            </label>
          </>
        )}
        <label>
          {tx ? "Số tiền" : "Thị trường"} (₫)
          <Money
            name={tx ? "amount" : "market"}
            value={trade?.amount ?? snap?.market}
          />
        </label>
        {tx ? (
          <label>
            Danh mục
            <input
              name="category"
              placeholder="Tùy chọn"
              defaultValue={trade?.category}
            />
          </label>
        ) : (
          <label>
            Change (₫)
            <Money
              name="change"
              optional
              placeholder="Tùy chọn"
              value={snap?.change}
            />
          </label>
        )}
        <label>
          Ghi chú
          <input
            name="note"
            defaultValue={editing?.note}
            placeholder="Tùy chọn"
          />
        </label>
        <button className="primary">
          {editing ? <Check size={17} /> : <Plus size={17} />}
          {editing ? "Lưu" : "Thêm"}
        </button>
      </div>
      {editing && (
        <footer>
          <button type="button" onClick={() => cancel()}>
            Hủy
          </button>
          <button
            type="button"
            className="negative"
            onClick={() => {
              if (confirm("Xóa dòng ngày " + when(editing.date) + "?")) {
                save({
                  ...ledger,
                  transactions: ledger.transactions.filter(
                    (t) => t.id !== editing.id,
                  ),
                  snapshots: ledger.snapshots.filter(
                    (s) => s.id !== editing.id,
                  ),
                });
                cancel();
              }
            }}
          >
            Xóa dòng
          </button>
        </footer>
      )}
    </form>
  );
}
