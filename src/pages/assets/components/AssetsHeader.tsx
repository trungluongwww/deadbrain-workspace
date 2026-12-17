import { useLanguage } from "@/i18n";
import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useWorkspace } from "@/hooks/useWorkspace";
import { importLedger } from "@/utils/importLedger";
import { migrate } from "@/utils/ledger";
import styles from "@/components/finance/finance.module.css";

export default function AssetsHeader({
  children,
  onImport,
}: {
  children: React.ReactNode;
  onImport: () => void;
}) {
  const { t, translate } = useLanguage();
  const { data, update } = useWorkspace();
  const [preview, setPreview] =
    useState<Awaited<ReturnType<typeof importLedger>>>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const picker = useRef<HTMLInputElement>(null);
  async function load(file: File) {
    setLoading(true);
    setError(undefined);
    try {
      setPreview(await importLedger(await file.arrayBuffer()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "");
    } finally {
      setLoading(false);
    }
  }
  const months = preview
    ? Object.values(preview.years)
        .flat()
        .filter((n) => n != null).length
    : 0;
  return (
    <>
      <div className="heading">
        <h1>{t("Tài sản")}</h1>
        <div className={styles.actions}>
          <input
            type="file"
            hidden
            ref={picker}
            accept=".xlsx"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void load(file);
              e.target.value = "";
            }}
          />
          <button
            className={styles.upload}
            disabled={loading}
            onClick={() => picker.current?.click()}
          >
            <Upload size={16} />
            {loading ? t("Đang đọc…") : t("Nhập Excel")}
          </button>
          {children}
        </div>
      </div>
      {error !== undefined && (
        <p role="alert">
          {t("Không đọc được tệp.")} {translate(error)}
        </p>
      )}
      {preview && (
        <div className="veil">
          <form
            className="modal"
            role="dialog"
            aria-label={t("Nhập Excel")}
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const assets = form.has("assets"),
                expenses = form.has("expenses");
              if (!assets && !expenses) return alert(t("Chọn phần cần nhập."));
              const next = migrate(preview, data.settings);
              update({
                ...(assets
                  ? { ledger: next.ledger, settings: next.settings }
                  : {}),
                ...(expenses ? { expenses: next.expenses } : {}),
              });
              setPreview(undefined);
              if (assets) onImport();
            }}
          >
            <h2>{t("Xem trước dữ liệu Excel")}</h2>
            <p role="alert">
              {t("Toàn bộ dữ liệu của từng phần được chọn sẽ bị thay thế.")}
            </p>
            <label className={styles.choice}>
              <input type="checkbox" name="assets" />
              {t("Tài sản ·")} {preview.transactions.length}{" "}
              {t("giao dịch", preview.transactions.length)} ·{" "}
              {preview.snapshots.length}{" "}
              {t("mốc định giá", preview.snapshots.length)}
            </label>
            <label className={styles.choice}>
              <input type="checkbox" name="expenses" />
              {t("Chi phí ·")} {months} {t("tháng", months)} ·{" "}
              {preview.notes ? t("Có ghi chú") : t("Không có ghi chú")}
            </label>
            <footer>
              <button type="button" onClick={() => setPreview(undefined)}>
                {t("Hủy")}
              </button>
              <button className="primary">{t("Thay thế phần đã chọn")}</button>
            </footer>
          </form>
        </div>
      )}
    </>
  );
}
