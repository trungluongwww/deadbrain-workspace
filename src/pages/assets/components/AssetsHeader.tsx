import { FileSpreadsheet, Upload, ChevronRight } from "lucide-react";
import { useState, useRef } from "react";
import { assets } from "@/config/navigation";
import { importLedger } from "@/utils/importLedger";
import type { Ledger } from "@/utils/ledger";
import styles from "../index.module.css";

type Props = {
  ledger: Ledger;
  onImport: (data: Ledger) => void;
  children: React.ReactNode;
};
export default function AssetsHeader({ ledger, onImport, children }: Props) {
  const [preview, setPreview] = useState<Ledger>();
  const [message, setMessage] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const hasData = Boolean(
    ledger.snapshots.length ||
    ledger.transactions.length ||
    Object.keys(ledger.years).length ||
    ledger.notes,
  );
  const [loading, setLoading] = useState(false);
  async function load(file: File) {
    setLoading(true);
    setMessage("");
    try {
      setPreview(await importLedger(await file.arrayBuffer()));
    } catch (error) {
      setMessage(
        "Không đọc được file. " + (error instanceof Error ? error.message : ""),
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <>
      <div className="heading">
        <h1>{assets.title}</h1>
        <input
          hidden
          ref={picker}
          type="file"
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
      </div>
      {message && <p role="alert">{message}</p>}
      {preview && (
        <div className="veil">
          <div className="modal" role="dialog">
            <h2>Xem trước dữ liệu</h2>
            <p>
              {preview.transactions.length} giao dịch ·{" "}
              {preview.snapshots.length} snapshot ·{" "}
              {
                Object.values(preview.years)
                  .flat()
                  .filter((v) => v != null).length
              }{" "}
              tháng có số liệu
            </p>
            <p>
              Các năm {Object.keys(preview.years).join(", ")} ·{" "}
              {preview.notes ? "Có ghi chú" : "Chưa có ghi chú"}
            </p>
            {hasData && (
              <p role="alert">
                Nhập file sẽ thay thế toàn bộ dữ liệu trong ba tab Tài sản.
              </p>
            )}
            <footer>
              <button onClick={() => setPreview(undefined)}>Hủy</button>
              <button
                className="primary"
                onClick={() => {
                  onImport(preview);
                  setPreview(undefined);
                }}
              >
                {hasData ? "Thay thế dữ liệu" : "Nhập dữ liệu"}
              </button>
            </footer>
          </div>
        </div>
      )}
      {children}
      {!hasData && (
        <button
          className={styles.welcome}
          onClick={() => picker.current?.click()}
          disabled={loading}
        >
          <FileSpreadsheet size={27} />
          <span>
            <b>Nhập từ Asset snapshot.xlsx</b>
            <small>Xem trước cả ba tab hoặc bắt đầu nhập bên dưới.</small>
          </span>
          <ChevronRight size={18} />
        </button>
      )}
    </>
  );
}
