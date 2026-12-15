import Layout from "@/layouts/layout";
import { useWorkspace } from "@/hooks/useWorkspace";
import { Check } from "lucide-react";
import styles from "./finance.module.css";
export default function FinanceLayout({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { status, retry } = useWorkspace();
  return (
    <Layout
      title={title}
      headerActions={
        status === "Đang lưu…"
          ? status
          : !status && (
              <>
                <Check size={15} />
                Đã lưu
              </>
            )
      }
    >
      {status && status !== "Đang lưu…" && (
        <button className="error" onClick={retry}>
          {status} · Thử lại
        </button>
      )}
      <section className={styles.finance}>{children}</section>
    </Layout>
  );
}
