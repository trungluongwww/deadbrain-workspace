import { useLanguage } from "@/i18n";
import { useWorkspace } from "@/hooks/useWorkspace";
import { keyOf, type Wallet } from "@/utils/ledger";
import { randomId } from "@/utils/randomId";
import { day } from "@/utils/workspace";
import { amount } from "@/components/finance/format";
import Money from "@/components/finance/Money";
import styles from "@/components/finance/finance.module.css";
export default function WalletForm({
  wallet,
  close,
}: {
  wallet?: Wallet;
  close: () => void;
}) {
  const { t } = useLanguage();
  const {
    data: { ledger },
    update,
  } = useWorkspace();
  const latestStart = [...ledger.transactions, ...ledger.snapshots]
    .filter((r) => r.walletId === wallet?.id)
    .reduce((d, r) => (r.date < d ? r.date : d), day());
  return (
    <div className="veil">
      <form
        role="dialog"
        aria-modal="true"
        aria-label={t("Thiết lập ví")}
        className={"modal " + styles.dialog}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const name = String(form.get("name")).trim();
          if (
            !name ||
            ledger.wallets.some(
              (w) =>
                w.id !== wallet?.id &&
                keyOf(w.name) === keyOf(name) &&
                name !== wallet?.name,
            )
          )
            return alert(t("Tên ví trống hoặc đã tồn tại."));
          const next = {
            id: wallet?.id ?? randomId(),
            name,
            openingDate: String(form.get("date")),
            openingBalance: amount(form, "balance"),
            ...(form.get("targetPercent") !== "" && {
              targetPercent: amount(form, "targetPercent"),
            }),
            archived: form.has("archived"),
          };
          update({
            ledger: {
              ...ledger,
              ...(next.archived && ledger.defaultWalletId === next.id
                ? { defaultWalletId: null }
                : {}),
              wallets: wallet
                ? ledger.wallets.map((w) => (w.id === wallet.id ? next : w))
                : [...ledger.wallets, next],
            },
          });
          close();
        }}
      >
        <h2>{wallet ? t("Chỉnh sửa ví") : t("Thêm ví")}</h2>
        <label>
          {t("Tên ví")}
          <input
            required
            autoFocus
            name="name"
            defaultValue={wallet?.name}
            placeholder={t("Ví dụ, Tiền mặt")}
          />
        </label>
        <label>
          {t("Ngày bắt đầu")}
          <input
            required
            type="date"
            name="date"
            max={latestStart}
            defaultValue={wallet?.openingDate ?? day()}
          />
        </label>
        <label>
          {t("Số dư ban đầu (₫)")}
          <Money name="balance" value={wallet?.openingBalance ?? 0} />
        </label>
        <label>
          {t("Tỷ trọng mục tiêu (%)")}
          <input
            type="number"
            name="targetPercent"
            min="0"
            max="100"
            step="0.1"
            placeholder={t("Chưa đặt")}
            defaultValue={wallet?.targetPercent}
          />
        </label>
        {wallet && (
          <label className={styles.choice}>
            <input
              type="checkbox"
              name="archived"
              defaultChecked={wallet.archived}
            />
            {t("Lưu trữ ví")}
          </label>
        )}
        <footer>
          <button type="button" onClick={close}>
            {t("Hủy")}
          </button>
          <button className="primary">{t("Lưu ví")}</button>
        </footer>
      </form>
    </div>
  );
}
