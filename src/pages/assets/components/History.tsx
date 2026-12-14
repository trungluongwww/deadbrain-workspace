import { Pencil } from "lucide-react";
import { signed, type Transaction, type timeline } from "@/utils/ledger";
import { fmt, when } from "./format";
import styles from "../index.module.css";

type Row = Transaction | ReturnType<typeof timeline>[number];
type Props = {
  rows: Row[];
  tx: boolean;
  wallet: string;
  count: number;
  onMore: () => void;
  onEdit: (row: Row) => void;
};
export default function History({
  rows,
  tx,
  wallet,
  count,
  onMore,
  onEdit,
}: Props) {
  return (
    <>
      <div className={styles.table}>
        <table>
          <thead>
            <tr>
              {(tx
                ? ["Ngày", "Ví", "Danh mục", "Số tiền", "Loại", "Ghi chú", ""]
                : [
                    "Ngày",
                    "Vốn",
                    "Thị trường",
                    "P/L %",
                    "P/L (₫)",
                    "Change",
                    "Ghi chú",
                    "",
                  ]
              ).map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, count).map((r) => {
              const edit = () => onEdit(r);
              return (
                <tr key={r.id} onClick={edit}>
                  <td>{when(r.date)}</td>
                  {"wallet" in r ? (
                    <>
                      <td>{r.wallet}</td>
                      <td>{r.category}</td>
                      <td
                        className={r.type === "Income" ? "green" : "negative"}
                      >
                        {fmt(signed(r))}
                      </td>
                      <td>{r.type === "Income" ? "Thu" : "Chi"}</td>
                    </>
                  ) : (
                    <>
                      <td>{fmt(r.capital)}</td>
                      <td>{fmt(r.market)}</td>
                      <td className={r.profit < 0 ? "negative" : "green"}>
                        {r.percent == null
                          ? "—"
                          : fmt(Number(r.percent.toFixed(2))) + "%"}
                      </td>
                      <td className={r.profit < 0 ? "negative" : "green"}>
                        {fmt(r.profit)}
                      </td>
                      <td>{r.change == null ? "" : fmt(r.change)}</td>
                    </>
                  )}
                  <td>{r.note}</td>
                  <td>
                    <button aria-label={"Sửa ngày " + r.date}>
                      <Pencil size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p>Chưa có dữ liệu {wallet}</p>}
      </div>
      {rows.length > count && (
        <button className="history" onClick={onMore}>
          Xem thêm
        </button>
      )}
    </>
  );
}
