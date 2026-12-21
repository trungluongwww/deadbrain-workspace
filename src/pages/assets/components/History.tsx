import { useConfirm } from "@/components/ConfirmModal";
import { useLanguage } from "@/i18n";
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
  const { t, optionLabel } = useLanguage();
  return (
    <select name="option" defaultValue={selected ?? ""}>
      <option value="">
        {items.some((o) => o.enabled) ? t("Không chọn") : t("Thêm tại Cài đặt")}
      </option>
      {items
        .filter((o) => o.enabled || o.id === selected)
        .sort((a, b) => a.order - b.order)
        .map((o) => (
          <option key={o.id} value={o.id}>
            {optionLabel(o)}
            {o.enabled ? "" : " " + t("(đã tắt)")}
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
  const { t } = useLanguage();
  const ask = useConfirm();
  return (
    <footer>
      <button type="button" onClick={cancel}>
        {t("Hủy")}
      </button>
      <button
        type="button"
        className="negative"
        onClick={async () => {
          if (await ask(t("Xóa bản ghi này?"))) remove();
        }}
      >
        {t("Xóa dòng")}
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
  const { t } = useLanguage();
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
          aria-label={t("Tìm trong") + " " + title.toLowerCase()}
          placeholder={t("Tìm kiếm…")}
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <input
          aria-label={t("Lọc tháng ·") + " " + title}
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
            {t("Bỏ lọc")}
          </button>
        )}
      </div>
      <div className={styles.table}>
        <table>
          <thead>
            <tr>
              {[t("Ngày"), ...headers, t("Ghi chú"), ""].map((h) => (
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
                  <button aria-label={t("Sửa ngày") + " " + when(r.date)}>
                    <Pencil size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!result.length && <p>{t("Chưa có dữ liệu")}</p>}
      </div>
      {result.length > count && (
        <button className="history" onClick={() => show(count + 30)}>
          {t("Xem thêm")}
        </button>
      )}
    </>
  );
}
