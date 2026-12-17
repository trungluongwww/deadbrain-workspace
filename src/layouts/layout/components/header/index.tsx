import { useLanguage } from "@/i18n";
import { ChevronDown, PanelLeft } from "lucide-react";
import type { ReactNode } from "react";
import Breadcrumb, { type BreadcrumbItem } from "../breadcrumb";
import CalculatorPopup from "../calculator";
import styles from "../../index.module.css";
type Props = {
  breadcrumbItems: BreadcrumbItem[];
  onToggle: () => void;
  children?: ReactNode;
};
export default function Header({ breadcrumbItems, onToggle, children }: Props) {
  const { t, language, setLanguage } = useLanguage();
  return (
    <nav className={styles.bar} aria-label={t("Điều hướng")}>
      <button aria-label={t("Thanh bên")} onClick={onToggle}>
        <PanelLeft size={19} />
      </button>
      <span />
      <Breadcrumb items={breadcrumbItems} />
      <div className={styles.saved}>{children}</div>
      <div className={styles.language}>
        <select
          aria-label={t("Ngôn ngữ")}
          value={language}
          onChange={(e) => setLanguage(e.target.value === "en" ? "en" : "vi")}
        >
          <option value="vi" lang="vi" aria-label="Tiếng Việt">
            VI
          </option>
          <option value="en" lang="en" aria-label="English">
            EN
          </option>
        </select>
        <ChevronDown size={14} aria-hidden="true" />
      </div>
      <CalculatorPopup />
    </nav>
  );
}
