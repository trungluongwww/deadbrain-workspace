import { Pencil } from "lucide-react";
import { Sector } from "recharts";
import { useLanguage } from "@/i18n";
import { useMoneyFormat } from "@/components/finance/format";
import type { Wallet } from "@/utils/ledger";
import styles from "./AssetAllocation.module.css";

const colors = [
  "#73d2af",
  "#90b9f5",
  "#ffcb76",
  "#bca7ed",
  "#ff998c",
  "#73d3e8",
  "#e5a4cb",
  "#c4d97e",
];
const radius = 145;
type Card = { w: Wallet; balance: number };

export default function AssetAllocation({
  hidden,
  cards,
  open,
  edit,
}: {
  hidden: boolean;
  cards: Card[];
  open: (id: string) => void;
  edit: (wallet: Wallet) => void;
}) {
  const { t, locale } = useLanguage();
  const { fmt } = useMoneyFormat();
  const sorted = [...cards].sort((a, b) => b.balance - a.balance);
  const positive = sorted.filter((c) => c.balance > 0);
  const total = positive.reduce((sum, c) => sum + c.balance, 0);
  const targetTotal = cards.reduce(
    (sum, c) => sum + (c.w.targetPercent ?? 0),
    0,
  );
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const share = (value: number) =>
    value > 0 && value / total < 0.0005
      ? "<" + percent.format(0.001)
      : percent.format(value / total);
  return (
    <article className={styles.panel}>
      <h2>{t("Phân bổ tài sản")}</h2>
      {!total ? (
        <p>{t("Chưa có ví có số dư dương.")}</p>
      ) : (
        cards.some((c) => c.balance < 0) && (
          <p>{t("Tỷ trọng chỉ tính trên các ví có số dư dương.")}</p>
        )
      )}
      <div className={styles.body}>
        {total > 0 && (
          <AllocationPie positive={positive} total={total} share={share} />
        )}
        <div className={styles.legend}>
          <div className={styles.columns}>
            <span>{t("Ví của bạn")}</span>
            <span>{t("Hiện tại")}</span>
            <span>{t("Mục tiêu")}</span>
            <span>{t("Lệch")}</span>
          </div>
          {sorted.map(({ w, balance }, i) => {
            const target = w.targetPercent;
            const current = Math.max(balance, 0);
            const diff =
              target == null || !total
                ? null
                : Math.round(((current / total) * 100 - target) * 10) / 10;
            const deviation = Math.abs(diff ?? 0);
            const tone =
              deviation < 5
                ? styles.green
                : deviation > 15
                  ? styles.red
                  : styles.yellow;
            return (
              <div className={styles.columns} key={w.id}>
                <button
                  type="button"
                  className={styles.wallet}
                  onClick={() => open(w.id)}
                >
                  <i
                    style={{
                      background:
                        balance > 0
                          ? colors[Math.min(i, colors.length - 1)]
                          : "var(--line)",
                    }}
                  />
                  <span>
                    {w.name}
                    {!hidden && <small>{fmt(balance)} ₫</small>}
                  </span>
                </button>
                <strong>{total ? share(current) : "—"}</strong>
                <button
                  type="button"
                  className={styles.target}
                  onClick={() => edit(w)}
                  title={t("Chỉnh sửa ví")}
                  aria-label={`${t("Chỉnh sửa ví")} · ${w.name} · ${t("Mục tiêu")} ${target == null ? t("Chưa đặt") : percent.format(target / 100)}`}
                >
                  {target == null ? "—" : percent.format(target / 100)}
                  <Pencil size={11} />
                </button>
                {diff == null ? (
                  <span>—</span>
                ) : (
                  <b className={tone}>
                    {diff > 0 ? "+" : ""}
                    {fmt(diff)}%
                  </b>
                )}
              </div>
            );
          })}
          {cards.some((c) => c.w.targetPercent != null) && (
            <div className={styles.sum}>
              {t("Tổng mục tiêu")}{" "}
              <strong className={targetTotal > 100.001 ? "negative" : "green"}>
                {percent.format(targetTotal / 100)}
              </strong>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function AllocationPie({
  positive,
  total,
  share,
}: {
  positive: Card[];
  total: number;
  share: (value: number) => string;
}) {
  const { t } = useLanguage();
  const wallets = positive.map(({ w, balance }, index) => ({
    id: w.id,
    name: w.name,
    balance,
    color: colors[Math.min(index, colors.length - 1)],
  }));
  // Keep the full wallet breakdown in the legend even when the pie is crowded.
  const limit = colors.length - 1;
  const slices =
    wallets.length <= colors.length
      ? wallets
      : [
          ...wallets.slice(0, limit),
          {
            id: null,
            name: t("Các ví khác"),
            color: colors[limit],
            balance: wallets
              .slice(limit)
              .reduce((sum, w) => sum + w.balance, 0),
          },
        ];

  // Place small slices on alternating sides of noon, with the tiniest nearest the top.
  slices.sort((a, b) => b.balance - a.balance);
  const threshold =
    slices.filter((s) => s.balance / total < 0.1).length > 4 ? 0.07 : 0.1;
  const small = slices.filter((s) => s.balance / total < threshold).reverse();
  const top = radius + 6 + Math.ceil(small.length / 2) * 28;
  const angles = [0, 0];
  const callouts = small.map((slice, i) => {
    const side = i % 2;
    const direction = side ? -1 : 1;
    const start = direction * angles[side];
    angles[side] += (360 * slice.balance) / total;
    return {
      slice,
      start,
      end: direction * angles[side],
      direction,
      row: Math.floor(i / 2),
    };
  });
  let angle = angles[0];
  const inside = slices.slice(0, slices.length - small.length).map((slice) => {
    const start = angle;
    angle += (360 * slice.balance) / total;
    return { slice, start, end: angle, direction: 0, row: 0 };
  });

  return (
    <svg viewBox={`-200 ${-top} 400 ${top + radius + 4}`} aria-hidden="true">
      {[...inside, ...callouts].map(({ slice, start, end, direction, row }) => {
        const mid = ((start + end) * Math.PI) / 360;
        const distance = direction
          ? radius
          : slices.length === 1
            ? 0
            : radius * 0.62;
        const x = Math.sin(mid) * distance;
        const y = -Math.cos(mid) * distance;
        const lineY = 21 - top + row * 28;
        const elbow = direction * Math.max(12 + row * 16, Math.abs(x));
        const inset = direction
          ? Math.max(
              16 + row * 16,
              radius * Math.sin((Math.abs(start) * Math.PI) / 180),
            ) + 5
          : 0;
        const width = direction
          ? 194 - inset
          : Math.min(126, (end - start) * 1.5);
        return (
          <g key={slice.id}>
            <Sector
              cx={0}
              cy={0}
              outerRadius={radius}
              startAngle={90 - start}
              endAngle={90 - end}
              fill={slice.color}
              stroke="var(--surface)"
              strokeWidth={Math.min(2, Math.abs(end - start))}
            />
            {direction !== 0 && (
              <polyline
                points={`${x},${y} ${elbow},${lineY} ${direction * 190},${lineY}`}
                stroke="#718579"
                strokeWidth="1.25"
                fill="none"
              />
            )}
            <foreignObject
              x={
                direction
                  ? direction * (194 - width / 2) - width / 2
                  : x - width / 2
              }
              y={direction ? lineY - 22 : y - 21}
              width={width}
              height={direction ? 22 : 44}
            >
              <div
                className={direction ? styles.outside : styles.inside}
                style={{ fontSize: width < 75 ? 12 : 14 }}
              >
                <span>{slice.name}</span>
                <b
                  style={
                    !direction && width < 65 ? { fontSize: 14 } : undefined
                  }
                >
                  {share(slice.balance)}
                </b>
              </div>
            </foreignObject>
          </g>
        );
      })}
    </svg>
  );
}
