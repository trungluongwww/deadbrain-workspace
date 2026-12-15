import { Pencil } from "lucide-react";
import { useState, type ReactNode } from "react";
import { when } from "@/components/finance/format";
import styles from "@/components/finance/finance.module.css";
import type { SelectOption } from "@/utils/ledger";
export function Options({
  items,
  selected,
}: {
  items: SelectOption[];
  selected?: string | null;
}) {
  return (
    <select name="option" defaultValue={selected ?? ""}>
      <option value="">
        {items.some((o) => o.enabled) ? "Không chọn" : "Thêm tại Cài đặt"}
      </option>
      {items
        .filter((o) => o.enabled || o.id === selected)
        .sort((a, b) => a.order - b.order)
        .map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
            {o.enabled ? "" : " (đã tắt)"}
          </option>
        ))}
    </select>
  );
}
export function EditActions({
  cancel,
  remove,
}: {
  cancel: () => void;
  remove: () => void;
}) {
  return (
    <footer>
      <button type="button" onClick={cancel}>
        Hủy
      </button>
      <button
        type="button"
        className="negative"
        onClick={() => {
          if (confirm("Xóa bản ghi này?")) remove();
        }}
      >
        Xóa dòng
      </button>
    </footer>
  );
}
export default function History<
  T extends { date: string; id: string; note: string },
>({
  title,
  rows,
  headers,
  cells,
  searchText,
  edit,
  children,
}: {
  title: string;
  rows: T[];
  headers: string[];
  cells: (row: T) => ReactNode;
  searchText: (row: T) => string;
  edit: (row: T) => void;
  children?: ReactNode;
}) {
  const [q, search] = useState("");
  const [month, filter] = useState("");
  const [count, show] = useState(30);
  const result = rows
    .filter(
      (r) =>
        r.date.startsWith(month) &&
        [when(r.date), r.note, searchText(r)]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .reverse();
  return (
    <>
      <div className={styles.toolbar}>
        <h2>
          {title} ({result.length})
        </h2>
        {children}
        <input
          type="search"
          aria-label={"Tìm trong " + title.toLowerCase()}
          placeholder="Tìm kiếm…"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <input
          aria-label={"Lọc tháng · " + title}
          type="month"
          value={month}
          onChange={(e) => filter(e.target.value)}
        />
        {(q || month) && (
          <button
            onClick={() => {
              search("");
              filter("");
              show(30);
            }}
          >
            Bỏ lọc
          </button>
        )}
      </div>
      <div className={styles.table}>
        <table>
          <thead>
            <tr>
              {["Ngày", ...headers, "Ghi chú", ""].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.slice(0, count).map((r) => (
              <tr key={r.id} onClick={() => edit(r)}>
                <td>{when(r.date)}</td>
                {cells(r)}
                <td>{r.note}</td>
                <td>
                  <button aria-label={"Sửa ngày " + when(r.date)}>
                    <Pencil size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!result.length && <p>Chưa có dữ liệu</p>}
      </div>
      {result.length > count && (
        <button className="history" onClick={() => show(count + 30)}>
          Xem thêm
        </button>
      )}
    </>
  );
}
