import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { Ledger } from "@/utils/ledger";
import { day } from "@/utils/workspace";
import Money from "./Money";
import { fmt } from "./format";
import styles from "../index.module.css";

export default function Expenses({
  ledger,
  save,
}: {
  ledger: Ledger;
  save: (l: Ledger) => void;
}) {
  const [year, setYear] = useState(Number(day().slice(0, 4)));
  const months = ledger.years[year] ?? Array<number | null>(12).fill(null);
  const total = months.reduce<number>((sum, n) => sum + (n ?? 0), 0);
  return (
    <div className={styles.expenses}>
      <div className={styles.toolbar}>
        <button
          aria-label="Năm trước"
          onClick={() => setYear(year - 1)}
          disabled={year <= 1000}
        >
          <ChevronLeft />
        </button>
        <strong>{year}</strong>
        <button
          aria-label="Năm sau"
          onClick={() => setYear(year + 1)}
          disabled={year >= 9999}
        >
          <ChevronRight />
        </button>
        <b>Tổng năm {fmt(total)} ₫</b>
      </div>
      <div className={styles.months}>
        {months.map((value, i) => (
          <label key={year + "-" + i}>
            Tháng {i + 1}
            <Money
              key={value ?? "blank"}
              value={value}
              optional
              name={"Tháng " + (i + 1)}
              placeholder="—"
              onCommit={(n) => {
                if (n === value) return;
                const next = [...months];
                next[i] = n;
                save({ ...ledger, years: { ...ledger.years, [year]: next } });
              }}
            />
          </label>
        ))}
      </div>
      <p>Nhập số âm hoặc dương. Nhấn Tab để sang tháng tiếp theo.</p>
      <label className={styles.notes}>
        Ghi chú chung
        <textarea
          placeholder="Ghi phép tính, khoản thu và khoản chi…"
          value={ledger.notes}
          onChange={(e) => save({ ...ledger, notes: e.target.value })}
        />
      </label>
    </div>
  );
}
