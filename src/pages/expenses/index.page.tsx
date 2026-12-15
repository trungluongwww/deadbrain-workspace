import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import FinanceLayout from "@/components/finance/FinanceLayout";
import { useWorkspace } from "@/hooks/useWorkspace";
import { financeProps } from "@/server/financeProps";
import { day } from "@/utils/workspace";
import Money from "@/components/finance/Money";
import { fmt } from "@/components/finance/format";
import styles from "@/components/finance/finance.module.css";

export const getServerSideProps = financeProps;
export default function Expenses() {
  const {
    data: { expenses },
    update,
  } = useWorkspace();
  const [year, setYear] = useState(Number(day().slice(0, 4)));
  const months = expenses.years[year] ?? Array<number | null>(12).fill(null);
  const total = months.reduce<number>((sum, n) => sum + (n ?? 0), 0);
  return (
    <FinanceLayout title="Chi phí">
      <div className="heading">
        <h1>Chi phí</h1>
      </div>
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
                  update({
                    expenses: {
                      ...expenses,
                      years: { ...expenses.years, [year]: next },
                    },
                  });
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
            value={expenses.notes}
            onChange={(e) =>
              update({ expenses: { ...expenses, notes: e.target.value } })
            }
          />
        </label>
      </div>
    </FinanceLayout>
  );
}
