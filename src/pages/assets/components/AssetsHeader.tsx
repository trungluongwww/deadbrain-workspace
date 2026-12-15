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
  const { data, update } = useWorkspace();
  const [preview, setPreview] =
    useState<Awaited<ReturnType<typeof importLedger>>>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  async function load(file: File) {
    setLoading(true);
    setError("");
    try {
      setPreview(await importLedger(await file.arrayBuffer()));
    } catch (err) {
      setError(
        "Không đọc được tệp. " + (err instanceof Error ? err.message : ""),
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <div className="heading">
        <h1>Tài sản</h1>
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
            {loading ? "Đang đọc…" : "Nhập Excel"}
          </button>
          {children}
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      {preview && (
        <div className="veil">
          <form
            className="modal"
            role="dialog"
            aria-label="Nhập Excel"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const assets = form.has("assets"),
                expenses = form.has("expenses");
              if (!assets && !expenses) return alert("Chọn phần cần nhập.");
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
            <h2>Xem trước dữ liệu Excel</h2>
            <p role="alert">
              Toàn bộ dữ liệu của từng phần được chọn sẽ bị thay thế.
            </p>
            <label className={styles.choice}>
              <input type="checkbox" name="assets" />
              Tài sản · {preview.transactions.length} giao dịch ·{" "}
              {preview.snapshots.length} mốc định giá
            </label>
            <label className={styles.choice}>
              <input type="checkbox" name="expenses" />
              Chi phí ·{" "}
              {
                Object.values(preview.years)
                  .flat()
                  .filter((n) => n != null).length
              }{" "}
              tháng · {preview.notes ? "Có" : "Không có"} ghi chú
            </label>
            <footer>
              <button type="button" onClick={() => setPreview(undefined)}>
                Hủy
              </button>
              <button className="primary">Thay thế phần đã chọn</button>
            </footer>
          </form>
        </div>
      )}
    </>
  );
}
