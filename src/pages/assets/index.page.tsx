import { useLanguage } from "@/i18n";
import type { GetServerSidePropsContext } from "next";
import { useRouter } from "next/router";
import { Fragment, useState } from "react";
import { ArrowLeft, Plus, Pencil, Star } from "lucide-react";
import FinanceLayout from "@/components/finance/FinanceLayout";
import styles from "@/components/finance/finance.module.css";
import { useWorkspace } from "@/hooks/useWorkspace";
import { financeProps } from "@/server/financeProps";
import { timeline, type Wallet } from "@/utils/ledger";
import { day } from "@/utils/workspace";
import WalletOverview from "./components/WalletOverview";
import WalletForm from "./components/WalletForm";
import SnapshotChart from "./components/SnapshotChart";
import Transactions from "./components/Transactions";
import Snapshots from "./components/Snapshots";

const privacyCookie = "hideAssetAmounts";

export function getServerSideProps({ query, req }: GetServerSidePropsContext) {
  if (query.tab === "expenses")
    return { redirect: { destination: "/expenses", permanent: false } };
  return {
    props: {
      ...financeProps().props,
      initiallyHidden: req.cookies[privacyCookie] === "1",
    },
  };
}
export default function AssetsPage({
  initiallyHidden,
}: {
  initiallyHidden: boolean;
}) {
  const [hidden, setHidden] = useState(initiallyHidden);
  function toggleAmounts() {
    document.cookie = `${privacyCookie}=${hidden ? "0" : "1"}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setHidden(!hidden);
  }
  const { t } = useLanguage();
  const {
    data: { ledger },
    update,
  } = useWorkspace();
  const router = useRouter();
  const [editing, edit] = useState<Wallet | "new">();
  const wallet = ledger.wallets.find((w) => w.id === router.query.wallet);
  const isDefault = wallet && wallet.id === ledger.defaultWalletId;
  const all = !wallet && router.query.tab === "transactions";
  const archived = ledger.wallets.filter((w) => w.archived);
  const today = day();
  const points = wallet ? timeline(ledger, wallet) : null;
  function navigate(tab?: string, id = wallet?.id) {
    void router.push(
      {
        pathname: "/assets",
        query: { ...(id && { wallet: id }), ...(tab && { tab }) },
      },
      undefined,
      { shallow: true },
    );
  }
  return (
    <FinanceLayout title={t("Tài sản")}>
      {wallet && points ? (
        <Fragment key={"detail:" + wallet.id}>
          <div className="heading">
            <button onClick={() => navigate(undefined, "")}>
              <ArrowLeft size={16} />
              {t("Tất cả ví")}
            </button>
            <div className={styles.actions}>
              {!wallet.archived && (
                <button
                  className={styles.upload}
                  aria-pressed={isDefault}
                  onClick={() =>
                    update({
                      ledger: {
                        ...ledger,
                        defaultWalletId: isDefault ? null : wallet.id,
                      },
                    })
                  }
                >
                  <Star size={16} fill={isDefault ? "currentColor" : "none"} />
                  {isDefault ? t("Bỏ mặc định") : t("Đặt làm mặc định")}
                </button>
              )}
              <button className={styles.upload} onClick={() => edit(wallet)}>
                <Pencil size={15} />
                {t("Chỉnh sửa ví")}
              </button>
            </div>
          </div>
          <div className="heading">
            <h1>
              {wallet.name}
              {wallet.archived ? " " + t("· Đã lưu trữ") : ""}
            </h1>
          </div>
          <SnapshotChart
            series={points.series.filter((p) => p.date <= today)}
          />
          <Snapshots wallet={wallet} points={points} />
          <details className={styles.closes}>
            <summary>{t("Giao dịch")}</summary>
            <Transactions wallet={wallet} />
          </details>
        </Fragment>
      ) : (
        <Fragment key="overview">
          <div className="heading">
            <h1>{t("Tài sản")}</h1>
            <div className={styles.actions}>
              {archived.length > 0 && (
                <select
                  className={styles.archiveSelect}
                  aria-label={t("Đã lưu trữ")}
                  value=""
                  onChange={(e) => navigate(undefined, e.target.value)}
                >
                  <option value="" disabled>
                    {t("Đã lưu trữ")} ({archived.length})
                  </option>
                  {archived.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              )}
              <button className="primary" onClick={() => edit("new")}>
                <Plus size={16} />
                {t("Thêm ví")}
              </button>
            </div>
          </div>
          <div className={styles.tabs}>
            <button aria-pressed={!all} onClick={() => navigate()}>
              {t("Tổng quan")}
            </button>
            <button aria-pressed={all} onClick={() => navigate("transactions")}>
              {t("Giao dịch")}
            </button>
          </div>
          {!ledger.wallets.length ? (
            <article>
              <h2>{t("Tạo ví đầu tiên")}</h2>
              <p>
                {t(
                  "Đặt tên ví và nhập số dư ban đầu để theo dõi dòng tiền và giá trị tài sản.",
                )}
              </p>
              <button className="primary" onClick={() => edit("new")}>
                {t("Tạo ví")}
              </button>
            </article>
          ) : all ? (
            <Transactions />
          ) : (
            <WalletOverview
              hidden={hidden}
              toggleAmounts={toggleAmounts}
              open={(id) => navigate(undefined, id)}
              edit={edit}
            />
          )}
        </Fragment>
      )}
      {editing && (
        <WalletForm
          wallet={editing === "new" ? undefined : editing}
          close={() => edit(undefined)}
        />
      )}
    </FinanceLayout>
  );
}
