import { useLanguage } from "@/i18n";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import FinanceLayout from "@/components/finance/FinanceLayout";
import { useWorkspace } from "@/hooks/useWorkspace";
import { financeProps } from "@/server/financeProps";
import { day } from "@/utils/workspace";
import Money from "@/components/finance/Money";
import { useMoneyFormat } from "@/components/finance/format";
import styles from "@/components/finance/finance.module.css";

export const getServerSideProps = financeProps;
export default function Expenses() {
  const { t } = useLanguage();
  const { fmt } = useMoneyFormat();
  const {
    data: { expenses },
    update,
  } = useWorkspace();
  const [year, setYear] = useState(Number(day().slice(0, 4)));
  const months = expenses.years[year] ?? Array<number | null>(12).fill(null);
  const total = months.reduce<number>((sum, n) => sum + (n ?? 0), 0);
  return (
    <FinanceLayout title={t("Chi phí")}>
      <div className="heading">
        <h1>{t("Chi phí")}</h1>
      </div>
      <div className={styles.expenses}>
        <div className={styles.toolbar}>
          <button
            aria-label={t("Năm trước")}
            onClick={() => setYear(year - 1)}
            disabled={year <= 1000}
          >
            <ChevronLeft />
          </button>
          <strong>{year}</strong>
          <button
            aria-label={t("Năm sau")}
            onClick={() => setYear(year + 1)}
            disabled={year >= 9999}
          >
            <ChevronRight />
          </button>
          <b>
            {t("Tổng năm")} {fmt(total)} ₫
          </b>
        </div>
        <div className={styles.months}>
          {months.map((value, i) => (
            <label key={year + "-" + i}>
              {t("Tháng")} {i + 1}
              <Money
                key={value ?? "blank"}
                value={value}
                optional
                name={t("Tháng") + " " + (i + 1)}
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
        <p>{t("Nhập số âm hoặc dương. Nhấn Tab để sang tháng tiếp theo.")}</p>
        <label className={styles.notes}>
          {t("Ghi chú chung")}
          <textarea
            placeholder={t("Ghi phép tính, khoản thu và khoản chi…")}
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
