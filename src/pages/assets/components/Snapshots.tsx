import { useState, useRef } from "react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { day } from "@/utils/workspace";
import { randomId } from "@/utils/randomId";
import type { Wallet, timeline } from "@/utils/ledger";
import Money from "@/components/finance/Money";
import { amount, fmt, delta } from "@/components/finance/format";
import styles from "@/components/finance/finance.module.css";
import History, { Options, EditActions } from "./History";

type Points = ReturnType<typeof timeline>;
type Row = Points["history"][number];
export default function Snapshots({
  wallet,
  points,
}: {
  wallet: Wallet;
  points: Points;
}) {
  const {
    data: { ledger, settings },
    update,
  } = useWorkspace();
  const [version, reset] = useState(0);
  const [date, setDate] = useState(day());
  const [id, setId] = useState("");
  const [value, setValue] = useState<number | null | undefined>();
  const ref = useRef<HTMLFormElement>(null);
  const current =
    points.history.find((s) => s.id === id) ??
    points.history.findLast((s) => s.date === date);
  const point = points.series.findLast((p) => p.date <= date);
  const book = point?.date === date ? point.book : (point?.market ?? 0);
  const market = value === undefined ? current?.market : value;
  const hasLegacyChange = points.history.some((s) => s.change != null);
  const reason = (s: Row) =>
    settings.reasons.find((o) => o.id === s.reasonId)?.label ?? "";
  function select(next: string, rowId = "") {
    reset((n) => n + 1);
    setDate(next);
    setId(rowId);
    setValue(undefined);
  }
  function remove() {
    update({
      ledger: {
        ...ledger,
        snapshots: ledger.snapshots.filter((s) => s.id !== current?.id),
      },
    });
    select(day());
  }
  return (
    <>
      {(!wallet.archived || current) && (
        <form
          ref={ref}
          className={styles.editor}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const row = {
              id: current?.id ?? randomId(),
              walletId: wallet.id,
              date,
              market: amount(f, "market"),
              reasonId: String(f.get("option")) || null,
              note: String(f.get("note")).trim(),
              change: current?.change,
            };
            update({
              ledger: {
                ...ledger,
                snapshots: current
                  ? ledger.snapshots.map((s) => (s.id === row.id ? row : s))
                  : [...ledger.snapshots, row],
              },
            });
            select(date, row.id);
          }}
        >
          <h2>
            {current ? "Sửa số dư cuối ngày" : "Chốt số dư cuối ngày"} ·{" "}
            {wallet.name}
          </h2>
          <div className={styles.fields}>
            <label>
              Ngày
              <input
                type="date"
                required
                min={wallet.openingDate}
                max={current && current.date > day() ? current.date : day()}
                value={date}
                onChange={(e) => select(e.target.value)}
              />
            </label>
            <div key={version} className={styles.inputs}>
              <label>
                Số dư cuối ngày (₫)
                <Money
                  name="market"
                  value={current?.market}
                  onValue={setValue}
                />
              </label>
              <label>
                Lý do
                <Options
                  items={settings.reasons}
                  selected={current?.reasonId}
                />
              </label>
              <label>
                Ghi chú
                <input
                  name="note"
                  placeholder="Tùy chọn"
                  defaultValue={current?.note}
                />
              </label>
            </div>
            <button className="primary">
              {current ? "Cập nhật" : "Lưu số dư"}
            </button>
          </div>
          <footer>
            Số dư theo sổ {fmt(book)} ₫ · Biến động{" "}
            {market == null ? (
              "—"
            ) : (
              <b className={market < book ? "negative" : "green"}>
                {delta(market - book)}
              </b>
            )}
          </footer>
          {current && (
            <EditActions cancel={() => select(day())} remove={remove} />
          )}
        </form>
      )}
      <p>
        Số dư cuối ngày đã bao gồm mọi giao dịch trong ngày. Lãi/lỗ (%) = (Số dư
        − Vốn ròng) / Số dư × 100.
      </p>
      <details className={styles.closes} open>
        <summary>Lịch sử chốt số dư ({points.history.length})</summary>
        <History
          title="Biến động số dư"
          rows={points.history}
          headers={[
            "Vốn ròng",
            "Số dư",
            "Biến động",
            "Lý do",
            "Lãi/lỗ",
            "P/L %",
            ...(hasLegacyChange ? ["Biến động đã nhập"] : []),
          ]}
          searchText={reason}
          cells={(s) => (
            <>
              <td>{fmt(s.capital)}</td>
              <td>{fmt(s.market)}</td>
              <td>{delta(s.delta)}</td>
              <td>{reason(s)}</td>
              <td>{delta(s.profit)}</td>
              <td>
                {s.percent == null
                  ? "—"
                  : fmt(Number(s.percent.toFixed(2))) + "%"}
              </td>
              {hasLegacyChange && (
                <td>{s.change == null ? "—" : fmt(s.change)}</td>
              )}
            </>
          )}
          edit={(s) => {
            select(s.date, s.id);
            requestAnimationFrame(() =>
              ref.current?.scrollIntoView({ block: "center" }),
            );
          }}
        />
      </details>
    </>
  );
}
