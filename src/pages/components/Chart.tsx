import { useLanguage } from "@/i18n";
import { useState } from "react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { TrendingUp, TrendingDown } from "lucide-react";
import type { Entry } from "@/utils/workspace";
export function shortDate(date: string) {
  return date.slice(5).split("-").reverse().join("/");
}
export function amount(value: number, unit: string, locale: string) {
  return (
    value.toLocaleString(locale, { maximumFractionDigits: 8 }) + " " + unit
  );
}
export default function Chart({
  entries,
  unit,
  numberOnly,
  edit,
}: {
  entries: Entry[];
  unit: string;
  numberOnly: boolean;
  edit: (entry: Entry) => void;
}) {
  const { t, locale } = useLanguage();
  const [range, setRange] = useState(30);
  const last = entries.at(-1)!;
  const data = entries.filter(
    (e) =>
      !range || Date.parse(last.date) - Date.parse(e.date) < range * 86400000,
  );
  const change = last.value - data[0].value;
  const Trend = change >= 0 ? TrendingUp : TrendingDown;
  return (
    <>
      <div className="summary">
        <button className="big" onClick={() => edit(last)}>
          {amount(last.value, unit, locale)}
        </button>
        {!numberOnly && (
          <select
            aria-label={t("Khoảng thời gian từ mốc cuối")}
            value={range}
            onChange={(e) => setRange(Number(e.target.value))}
          >
            <option value={7}>{t("7 ngày")}</option>
            <option value={30}>{t("30 ngày")}</option>
            <option value={90}>{t("90 ngày")}</option>
            <option value={0}>{t("Tất cả")}</option>
          </select>
        )}
      </div>
      {data.length > 1 && (
        <div className={"change " + (change < 0 ? "negative" : "")}>
          <Trend size={16} />
          {change > 0 ? "+" : ""}
          {amount(change, unit, locale)}{" "}
          {data[0].value !== 0 &&
            "(" +
              Math.abs((change / data[0].value) * 100).toFixed(1) +
              "%)"}{" "}
          <small>
            {t("từ")} {shortDate(data[0].date)}
          </small>
        </div>
      )}
      {!numberOnly && (
        <div className="plot">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart
              data={data}
              margin={{ top: 10, right: 18, bottom: 0, left: 0 }}
              onClick={(state) => {
                const item = data[Number(state.activeTooltipIndex)];
                if (item) edit(item);
              }}
            >
              <defs>
                <linearGradient
                  id={"fill" + last.id}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop stopColor="#52b58e" stopOpacity={0.32} />
                  <stop offset="100%" stopColor="#52b58e" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                strokeDasharray="4 4"
                stroke="var(--line)"
              />
              <XAxis
                dataKey="date"
                tickFormatter={shortDate}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
                tickMargin={10}
              />
              <YAxis
                domain={["auto", "auto"]}
                tickFormatter={(v) =>
                  Intl.NumberFormat("en", {
                    notation: "compact",
                    maximumFractionDigits: 2,
                  }).format(v)
                }
                tickLine={false}
                axisLine={false}
                width={60}
                tickMargin={9}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--line)",
                }}
                formatter={(v) => [
                  amount(Number(v), unit, locale),
                  t("Giá trị"),
                ]}
              />
              <Area
                type="monotone"
                dataKey="value"
                isAnimationActive={false}
                stroke="var(--positive)"
                strokeWidth={2.6}
                fill={"url(#fill" + last.id + ")"}
                dot={(p) => (
                  <circle
                    key={p.index}
                    cx={p.cx}
                    cy={p.cy}
                    r={p.index === data.length - 1 ? 5 : 0}
                    stroke="var(--surface)"
                    strokeWidth={2}
                    fill="var(--positive)"
                  />
                )}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );
}
