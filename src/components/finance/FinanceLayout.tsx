import { useLanguage } from "@/i18n";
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
  const { t, translate } = useLanguage();
  const { status, retry } = useWorkspace();
  return (
    <Layout
      title={title}
      headerActions={
        status === "Đang lưu…"
          ? t("Đang lưu…")
          : !status && (
              <>
                <Check size={15} />
                {t("Đã lưu")}
              </>
            )
      }
    >
      {status && status !== "Đang lưu…" && (
        <button className="error" onClick={retry}>
          {translate(status)} · {t("Thử lại")}
        </button>
      )}
      <section className={styles.finance}>{children}</section>
    </Layout>
  );
}
