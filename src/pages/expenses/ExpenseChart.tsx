import { memo } from "react";
import {
  Bar,
  BarChart,
  type BarShapeProps,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useMoneyFormat } from "@/components/finance/format";
import styles from "@/components/finance/finance.module.css";
import { useLanguage } from "@/i18n";

function MonthBar({ x, y, width, height, payload }: BarShapeProps) {
  const amount = payload.amount;
  if (amount == null) return null;
  if (amount === 0)
    return <circle cx={x + width / 2} cy={y} r={4} fill="var(--secondary)" />;
  return (
    <rect
      x={x}
      y={Math.min(y, y + height)}
      width={width}
      height={Math.abs(height)}
      rx={4}
      fill={amount < 0 ? "var(--danger)" : "var(--positive)"}
    />
  );
}

export default memo(function ExpenseChart({
  months,
}: {
  months: (number | null)[];
}) {
  const { t, locale } = useLanguage();
  const { fmt } = useMoneyFormat();
  const recorded = months.filter((n) => n !== null);
  const total = recorded.reduce((sum, n) => sum + n, 0);
  const count = recorded.length;
  const compact = new Intl.NumberFormat(locale, { notation: "compact" });
  const data = months.map((amount, i) => ({ month: i + 1, amount }));

  return (
    <article
      className={styles.expenseChart}
      aria-label={t("Chi phí theo tháng")}
    >
      <div className={styles.stats}>
        <div>
          {t("Tổng năm")}
          <b
            className={total < 0 ? "negative" : total > 0 ? "green" : undefined}
          >
            {count ? fmt(total) + " ₫" : "—"}
          </b>
        </div>
        <div>
          {t("Trung bình tháng")}
          <b>{count ? fmt(Math.round(total / count)) + " ₫" : "—"}</b>
        </div>
        <div>
          {t("Số tháng đã nhập")}
          <b>{count} / 12</b>
        </div>
      </div>
      {count ? (
        <ResponsiveContainer width="100%" height={180}>
          <BarChart
            data={data}
            margin={{ top: 10, right: 4, bottom: 0, left: 0 }}
          >
            <CartesianGrid
              vertical={false}
              stroke="var(--line)"
              strokeDasharray="3 4"
            />
            <XAxis
              dataKey="month"
              interval={0}
              axisLine={false}
              tickLine={false}
              height={26}
            />
            <YAxis
              domain={
                recorded.every((amount) => amount === 0) ? [-1, 1] : undefined
              }
              allowDecimals={false}
              width={60}
              tickFormatter={compact.format}
              tickCount={5}
              axisLine={false}
              tickLine={false}
            />
            <ReferenceLine y={0} stroke="var(--outline)" />
            <Tooltip
              cursor={{ fill: "var(--hover)" }}
              filterNull={false}
              content={({ active, label }) => {
                if (!active || label == null) return null;
                const amount = months[Number(label) - 1];
                return (
                  <article>
                    {t("Tháng")} {label}
                    <br />
                    <b>
                      {amount == null
                        ? t("Chưa có dữ liệu")
                        : fmt(amount) + " ₫"}
                    </b>
                  </article>
                );
              }}
            />
            <Bar
              dataKey="amount"
              shape={MonthBar}
              maxBarSize={32}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <p>{t("Nhập số tiền bên dưới để xem biểu đồ.")}</p>
      )}
    </article>
  );
});
