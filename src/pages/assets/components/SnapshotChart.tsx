import { useLanguage } from "@/i18n";
import { useState } from "react";
import {
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Line,
  ComposedChart,
} from "recharts";
import type { Point } from "@/utils/ledger";
import { when, useMoneyFormat } from "@/components/finance/format";
import styles from "@/components/finance/finance.module.css";

const ranges = {
  "1M": 1,
  "3M": 3,
  "6M": 6,
  YTD: "yearStart",
  "1Y": 12,
  "Tất cả": "all",
} as const;

type Range = keyof typeof ranges;

function startDate(latest: string, range: Range) {
  const months = ranges[range];
  if (months === "all") return "";
  if (months === "yearStart") return latest.slice(0, 4) + "-01-01";

  // Clamp the day to the last day of the target month (e.g. March 31 → February 28).
  const date = new Date(latest);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() - months + 1, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date.toISOString().slice(0, 10);
}

export default function SnapshotChart({
  series,
  percentOnly = false,
}: {
  series: Point[];
  percentOnly?: boolean;
}) {
  const { t, translate } = useLanguage();
  const { fmt } = useMoneyFormat();
  const [range, setRange] = useState<Range>("Tất cả");
  const latest = series.at(-1);
  if (!latest) return null;

  const start = startDate(latest.date, range);
  const visible = start
    ? series.filter((point) => point.date >= start)
    : series;
  const first = visible[0];
  const percent = (n: number | null) =>
    n == null ? "—" : fmt(Number(n.toFixed(2))) + "%";
  const validCount = percentOnly
    ? visible.filter((point) => point.percent != null).length
    : visible.length;
  const spansYears = first.date.slice(0, 4) !== latest.date.slice(0, 4);
  return (
    <article className={styles.chart}>
      <div className={styles.stats}>
        {!percentOnly && (
          <>
            <div>
              {t("Số dư ·")} {when(latest.date)}
              <b>{fmt(latest.market)} ₫</b>
            </div>
            <div>
              {t("Vốn ròng")}
              <b>{fmt(latest.capital)} ₫</b>
            </div>
          </>
        )}
        <div>
          {t("Lãi / lỗ")}
          {percentOnly && " · " + when(latest.date)}
          <b className={latest.profit < 0 ? "negative" : "green"}>
            {!percentOnly && fmt(latest.profit) + " ₫ · "}
            {percent(latest.percent)}
          </b>
        </div>
      </div>
      {series.length > 0 && (
        <>
          <div className={styles.chartToolbar}>
            <div
              className={styles.ranges}
              role="group"
              aria-label={t("Khoảng thời gian")}
            >
              {(Object.keys(ranges) as Range[]).map((label) => (
                <button
                  key={label}
                  type="button"
                  title={label === "YTD" ? t("Từ đầu năm") : translate(label)}
                  aria-pressed={range === label}
                  onClick={() => setRange(label)}
                >
                  {translate(label)}
                </button>
              ))}
            </div>
            <span>
              {when(first.date)} – {when(latest.date)} · {visible.length}{" "}
              {t("mốc", visible.length)}
            </span>
          </div>
          {validCount > 0 ? (
            <div className={styles.plot}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  key={percentOnly ? "percent" : "amount"}
                  data={visible}
                  margin={{ left: 5, right: 15, top: 12 }}
                >
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="4 4"
                    stroke="var(--line)"
                  />
                  <XAxis
                    dataKey="date"
                    padding={{ left: 8, right: 16 }}
                    tickFormatter={(v) =>
                      spansYears ? when(v) : when(v).slice(0, 5)
                    }
                    minTickGap={30}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    width={60}
                    domain={["auto", "auto"]}
                    tickFormatter={(n) =>
                      percentOnly
                        ? fmt(n) + "%"
                        : Intl.NumberFormat("en", {
                            notation: "compact",
                          }).format(n)
                    }
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      const p = payload?.[0]?.payload as Point | undefined;
                      return active && p ? (
                        <article>
                          <b>{when(p.date)}</b>
                          {percentOnly ? (
                            <p>
                              {t("Lãi/lỗ")} {percent(p.percent)}
                            </p>
                          ) : (
                            <p>
                              {t("Số dư")} {fmt(p.market)} ₫<br />
                              {t("Vốn ròng")} {fmt(p.capital)} ₫<br />
                              {t("Lãi/lỗ")} {fmt(p.profit)} ₫
                            </p>
                          )}
                        </article>
                      ) : null;
                    }}
                  />
                  <Area
                    dataKey={percentOnly ? "percent" : "market"}
                    name={percentOnly ? t("Lãi/lỗ") : t("Số dư")}
                    stroke="var(--accent)"
                    strokeWidth={2}
                    dot={percentOnly || visible.length === 1}
                    fill="var(--selected)"
                    isAnimationActive={false}
                  />
                  {!percentOnly && (
                    <Line
                      dataKey="capital"
                      name={t("Vốn ròng")}
                      stroke="#b98742"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      dot={visible.length === 1}
                      isAnimationActive={false}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p>{t("Chưa có dữ liệu tỷ lệ lãi/lỗ trong khoảng này.")}</p>
          )}
        </>
      )}
    </article>
  );
}
