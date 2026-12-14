import { useRef, useState } from "react";
import {
  type Ledger,
  type Transaction,
  type Snapshot,
  timeline,
  signed,
} from "@/utils/ledger";
import { fmt, when } from "./format";
import EntryForm from "./EntryForm";
import History from "./History";
import SnapshotChart from "./SnapshotChart";
import styles from "../index.module.css";

type Props = { ledger: Ledger; save: (ledger: Ledger) => void; tx: boolean };
export default function Records({ ledger, save, tx }: Props) {
  const [editing, setEditing] = useState<Snapshot | Transaction>();
  const [wallet, setWallet] = useState("");
  const [query, search] = useState("");
  const [month, setMonth] = useState("");
  const [count, setCount] = useState(30);
  const editor = useRef<HTMLFormElement>(null);
  const series = timeline(ledger);
  const used = [...new Set(ledger.transactions.map((t) => t.wallet))];
  const filtered = ledger.transactions.filter(
    (t) => !wallet || t.wallet === wallet,
  );
  const balances = used.map((name) => ({
    name,
    total: ledger.transactions
      .filter((t) => t.wallet === name)
      .reduce((n, t) => n + signed(t), 0),
  }));
  const rows = (
    tx
      ? [...filtered].sort((a, b) => a.date.localeCompare(b.date))
      : [...series]
  )
    .reverse()
    .filter(
      (r) =>
        r.date.startsWith(month) &&
        [r.note, when(r.date), ...("wallet" in r ? [r.wallet, r.category] : [])]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  function reset() {
    setEditing(undefined);
    setWallet("");
    setMonth("");
    search("");
    setCount(30);
  }
  return (
    <>
      {!tx && <SnapshotChart series={series} />}
      {tx && used.length > 0 && (
        <div className={styles.balances}>
          {balances.map((b) => (
            <button
              aria-pressed={wallet === b.name}
              key={b.name}
              onClick={() => setWallet(wallet === b.name ? "" : b.name)}
            >
              {b.name}
              <b>{fmt(b.total)} ₫</b>
            </button>
          ))}
        </div>
      )}
      <EntryForm
        ledger={ledger}
        save={save}
        tx={tx}
        wallet={wallet}
        used={used}
        editing={editing}
        editor={editor}
        reset={reset}
        cancel={() => setEditing(undefined)}
      />
      <p>
        {tx
          ? "Nhập số dương và chọn Thu hoặc Chi. Bấm vào ví để lọc lịch sử."
          : "Vốn = thu − chi của ví Stock đến hết ngày ghi. P/L % = (Thị trường − Vốn) / Thị trường × 100."}
      </p>
      <div className={styles.toolbar}>
        <h2>Lịch sử ({rows.length})</h2>
        <input
          type="search"
          aria-label="Tìm trong lịch sử"
          placeholder="Tìm kiếm…"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <input
          type="month"
          aria-label="Lọc tháng"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
        {(month || query || wallet) && <button onClick={reset}>Bỏ lọc</button>}
      </div>
      <History
        rows={rows}
        tx={tx}
        wallet={wallet}
        count={count}
        onMore={() => setCount((n) => n + 30)}
        onEdit={(row) => {
          setEditing(row);
          requestAnimationFrame(() =>
            editor.current?.scrollIntoView({
              block: "center",
              behavior: "smooth",
            }),
          );
        }}
      />
    </>
  );
}
