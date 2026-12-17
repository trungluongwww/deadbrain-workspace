import { useLanguage } from "@/i18n";
import SnapshotChart from "./SnapshotChart";
import { ChevronRight, Star, Wallet } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useMoneyFormat } from "@/components/finance/format";
import styles from "@/components/finance/finance.module.css";
import { timeline } from "@/utils/ledger";
import { day } from "@/utils/workspace";
export default function WalletOverview({
  open,
}: {
  open: (id: string) => void;
}) {
  const { t } = useLanguage();
  const { fmt, delta } = useMoneyFormat();
  const {
    data: { ledger },
  } = useWorkspace();
  const today = day();
  const cards = ledger.wallets.map((w) => {
    const series = timeline(ledger, w).series.filter((p) => p.date <= today);
    const last = series.at(-1);
    return {
      w,
      series,
      balance: last?.market ?? 0,
      profit: last?.profit ?? 0,
      values: series.slice(-30).map((p) => p.market),
    };
  });
  const featured = cards.find(
    (c) => c.w.id === ledger.defaultWalletId && !c.w.archived,
  );
  return (
    <>
      <article className={styles.total}>
        {t("Tổng tài sản")}
        <strong>{fmt(cards.reduce((sum, c) => sum + c.balance, 0))} ₫</strong>
        <span>
          {cards.length} {t("ví", cards.length)} · {t("Bao gồm ví đã lưu trữ")}
        </span>
      </article>
      {featured && (
        <>
          <div className={styles.toolbar}>
            <h2>
              <button className="green" onClick={() => open(featured.w.id)}>
                <Star size={16} fill="currentColor" />
                {t("Ví mặc định ·")} {featured.w.name}
                <ChevronRight size={16} />
              </button>
            </h2>
          </div>
          <SnapshotChart key={featured.w.id} series={featured.series} />
        </>
      )}
      {[false, true].map((archived) => {
        const items = cards.filter((c) => c.w.archived === archived);
        if (!items.length) return null;
        return (
          <div key={String(archived)}>
            <div className={styles.toolbar}>
              <h2>
                {archived ? t("Đã lưu trữ") : t("Ví của bạn")} ({items.length})
              </h2>
            </div>
            <div className={styles.cards}>
              {items.map(({ w, balance, profit, values }) => {
                const min = Math.min(...values),
                  span = Math.max(...values) - min;
                return (
                  <button
                    className={styles.card}
                    key={w.id}
                    onClick={() => open(w.id)}
                  >
                    <span>
                      {featured?.w.id === w.id ? (
                        <Star
                          aria-label={t("Ví mặc định")}
                          size={17}
                          fill="currentColor"
                          className="green"
                        />
                      ) : (
                        <Wallet size={17} />
                      )}
                      {w.name}
                      <ChevronRight size={16} />
                    </span>
                    <strong>{fmt(balance)} ₫</strong>
                    <small
                      className={
                        profit < 0 ? "negative" : profit ? "green" : "muted"
                      }
                    >
                      {t("Lãi / lỗ")} {delta(profit)}
                    </small>
                    <svg
                      viewBox="0 0 200 42"
                      width="100%"
                      height="42"
                      preserveAspectRatio="none"
                      aria-hidden
                    >
                      <polyline
                        fill="none"
                        stroke={profit < 0 ? "#bf6655" : "#36976d"}
                        strokeWidth="2"
                        vectorEffect="non-scaling-stroke"
                        points={
                          span
                            ? values
                                .map(
                                  (v, i) =>
                                    (i * 200) / (values.length - 1) +
                                    "," +
                                    (39 - (36 * (v - min)) / span),
                                )
                                .join(" ")
                            : "0,23 200,23"
                        }
                      />
                    </svg>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}
