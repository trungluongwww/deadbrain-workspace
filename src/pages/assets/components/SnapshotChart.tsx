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
import type { timeline } from "@/utils/ledger";
import { fmt, when } from "./format";
import styles from "../index.module.css";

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
}: {
  series: ReturnType<typeof timeline>;
}) {
  const [range, setRange] = useState<Range>("Tất cả");
  const latest = series.at(-1);
  if (!latest) return null;

  const start = startDate(latest.date, range);
  const visible = start
    ? series.filter((point) => point.date >= start)
    : series;
  const first = visible[0];
  const spansYears = first.date.slice(0, 4) !== latest.date.slice(0, 4);
  return (
    <article className={styles.chart}>
      <div className={styles.stats}>
        <div>
          Thị trường · {when(latest.date)}
          <b>{fmt(latest.market)} ₫</b>
        </div>
        <div>
          Vốn Stock<b>{fmt(latest.capital)} ₫</b>
        </div>
        <div>
          Lãi / lỗ
          <b className={latest.profit < 0 ? "negative" : "green"}>
            {fmt(latest.profit)} ₫ ·{" "}
            {latest.percent == null
              ? "—"
              : fmt(Number(latest.percent.toFixed(2))) + "%"}
          </b>
        </div>
      </div>
      {series.length > 1 && (
        <>
          <div className={styles.chartToolbar}>
            <div
              className={styles.ranges}
              role="group"
              aria-label="Khoảng thời gian"
            >
              {(Object.keys(ranges) as Range[]).map((label) => (
                <button
                  key={label}
                  type="button"
                  title={label === "YTD" ? "Từ đầu năm" : label}
                  aria-pressed={range === label}
                  onClick={() => setRange(label)}
                >
                  {label}
                </button>
              ))}
            </div>
            <span>
              {when(first.date)} – {when(latest.date)} · {visible.length} mốc
            </span>
          </div>
          <div className={styles.plot}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={visible}
                margin={{ left: 5, right: 15, top: 12 }}
              >
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="4 4"
                  stroke="#e4eae7"
                />
                <XAxis
                  dataKey="date"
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
                    Intl.NumberFormat("en", { notation: "compact" }).format(n)
                  }
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  labelFormatter={(s) => when(String(s))}
                  formatter={(n) => fmt(Number(n)) + " ₫"}
                />
                <Area
                  dataKey="market"
                  name="Thị trường"
                  stroke="#267753"
                  strokeWidth={2}
                  dot={visible.length === 1}
                  fill="#d9f1e4"
                  isAnimationActive={false}
                />
                <Line
                  dataKey="capital"
                  name="Vốn Stock"
                  stroke="#b98742"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={visible.length === 1}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </article>
  );
}
