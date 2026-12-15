import { PanelLeft } from "lucide-react";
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
  return (
    <nav className={styles.bar} aria-label="Điều hướng">
      <button aria-label="Thanh bên" onClick={onToggle}>
        <PanelLeft size={19} />
      </button>
      <span />
      <Breadcrumb items={breadcrumbItems} />
      <div className={styles.saved}>{children}</div>
      <CalculatorPopup />
    </nav>
  );
}
