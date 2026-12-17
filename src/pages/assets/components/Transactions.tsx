import { useLanguage } from "@/i18n";
import { useState, useRef } from "react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { day } from "@/utils/workspace";
import { randomId } from "@/utils/randomId";
import { signed, type Wallet, type Transaction } from "@/utils/ledger";
import Money from "@/components/finance/Money";
import { amount, useMoneyFormat } from "@/components/finance/format";
import styles from "@/components/finance/finance.module.css";
import History, { Options, EditActions } from "./History";

export default function Transactions({ wallet }: { wallet?: Wallet }) {
  const { t } = useLanguage();
  const { delta } = useMoneyFormat();
  const {
    data: { ledger, settings },
    update,
  } = useWorkspace();
  const [editing, edit] = useState<Transaction>();
  const [filter, setFilter] = useState(wallet?.id ?? "");
  const [last, setLast] = useState("");
  const [version, reset] = useState(0);
  const ref = useRef<HTMLFormElement>(null);
  const wallets = ledger.wallets.filter(
    (w) => !w.archived || w.id === editing?.walletId,
  );
  const archivedFilter = ledger.wallets.some(
    (w) => w.id === filter && w.archived,
  );
  const walletName = (r: Transaction) =>
    ledger.wallets.find((w) => w.id === r.walletId)?.name ?? "";
  const category = (r: Transaction) =>
    settings.categories.find((o) => o.id === r.categoryId)?.label ?? "";
  function save(transactions: Transaction[]) {
    update({ ledger: { ...ledger, transactions } });
    edit(undefined);
    reset((v) => v + 1);
  }
  return (
    <>
      {((!wallet && !archivedFilter && wallets.length > 0) || editing) && (
        <form
          className={styles.editor}
          key={editing?.id ?? version + "-" + filter}
          ref={ref}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const walletId = String(f.get("wallet"));
            const row: Transaction = {
              id: editing?.id ?? randomId(),
              date: String(f.get("date")),
              walletId,
              amount: amount(f, "amount"),
              type: f.get("type") === "Income" ? "Income" : "Expense",
              categoryId: String(f.get("option")) || null,
              note: String(f.get("note")).trim(),
            };
            if (row.amount <= 0) return alert(t("Nhập số tiền lớn hơn 0."));
            if (row.date < wallets.find((w) => w.id === walletId)!.openingDate)
              return alert(t("Ngày giao dịch phải từ ngày bắt đầu của ví."));
            save(
              editing
                ? ledger.transactions.map((t) => (t.id === row.id ? row : t))
                : [...ledger.transactions, row],
            );
            setLast(walletId);
          }}
        >
          <h2>{editing ? t("Sửa giao dịch") : t("Thêm giao dịch")}</h2>
          <div className={styles.fields}>
            <label>
              {t("Ngày")}
              <input
                type="date"
                required
                name="date"
                defaultValue={editing?.date ?? day()}
                max={editing && editing.date > day() ? editing.date : day()}
              />
            </label>
            <label>
              {t("Ví")}
              <select
                name="wallet"
                required
                defaultValue={
                  editing?.walletId ??
                  (filter || last || ledger.defaultWalletId || "")
                }
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Loại")}
              <select name="type" defaultValue={editing?.type}>
                <option value="Income">{t("Tiền vào (+)")}</option>
                <option value="Expense">{t("Tiền ra (−)")}</option>
              </select>
            </label>
            <label>
              {t("Số tiền (₫)")}
              <Money name="amount" value={editing?.amount} />
            </label>
            <label>
              {t("Danh mục")}
              <Options
                items={settings.categories}
                selected={editing?.categoryId}
              />
            </label>
            <label>
              {t("Ghi chú")}
              <input
                name="note"
                placeholder={t("Tùy chọn")}
                defaultValue={editing?.note}
              />
            </label>
            <button className="primary">
              {editing ? t("Lưu") : t("Thêm giao dịch")}
            </button>
          </div>
          {editing && (
            <EditActions
              cancel={() => edit(undefined)}
              remove={() =>
                save(ledger.transactions.filter((t) => t.id !== editing.id))
              }
            />
          )}
        </form>
      )}
      {!wallet && (
        <p>
          {t(
            "Dòng tiền ra chỉ thay đổi số dư ví. Chi phí tháng được ghi riêng.",
          )}
        </p>
      )}
      <History
        title={t("Lịch sử giao dịch")}
        rows={ledger.transactions.filter(
          (t) => !filter || t.walletId === filter,
        )}
        headers={[t("Ví"), t("Danh mục"), t("Số tiền"), t("Loại")]}
        searchText={(t) => walletName(t) + " " + category(t)}
        cells={(row) => (
          <>
            <td>{walletName(row)}</td>
            <td>{category(row)}</td>
            <td className={row.type === "Income" ? "green" : "negative"}>
              {delta(signed(row))}
            </td>
            <td>{row.type === "Income" ? t("Tiền vào") : t("Tiền ra")}</td>
          </>
        )}
        edit={(t) => {
          edit(t);
          requestAnimationFrame(() =>
            ref.current?.scrollIntoView({ block: "center" }),
          );
        }}
      >
        {!wallet && (
          <select
            aria-label={t("Lọc ví")}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">{t("Tất cả ví")}</option>
            {ledger.wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        )}
      </History>
    </>
  );
}
