import { useLanguage } from "@/i18n";
import SnapshotChart from "./SnapshotChart";
import AssetAllocation from "./AssetAllocation";
import { ChevronRight, Star } from "lucide-react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { useMoneyFormat } from "@/components/finance/format";
import styles from "@/components/finance/finance.module.css";
import { timeline, type Wallet } from "@/utils/ledger";
import { day } from "@/utils/workspace";
export default function WalletOverview({
  open,
  edit,
}: {
  open: (id: string) => void;
  edit: (wallet: Wallet) => void;
}) {
  const { t } = useLanguage();
  const { fmt } = useMoneyFormat();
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
    };
  });
  const active = cards.filter(({ w }) => !w.archived);
  const featured = active.find((c) => c.w.id === ledger.defaultWalletId);
  return (
    <>
      <article className={styles.total}>
        {t("Tổng tài sản")}
        <strong>{fmt(cards.reduce((sum, c) => sum + c.balance, 0))} ₫</strong>
        <span>
          {cards.length} {t("ví", cards.length)} · {t("Bao gồm ví đã lưu trữ")}
        </span>
      </article>
      {active.length > 0 && (
        <AssetAllocation cards={active} open={open} edit={edit} />
      )}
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
    </>
  );
}
