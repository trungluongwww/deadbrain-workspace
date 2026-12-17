import { useLanguage } from "@/i18n";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import styles from "../../index.module.css";
export type BreadcrumbItem = { title: string; href?: string };
export default function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  const { t } = useLanguage();
  return (
    <>
      <div className={styles.workspace}>
        {t("Không gian cá nhân")}
        <ChevronRight size={14} />
      </div>
      {items.map(({ title, href }, index) => (
        <Fragment key={index}>
          {index > 0 && <ChevronRight size={14} />}
          {href ? (
            <Link className={styles.crumb} href={href}>
              {title}
            </Link>
          ) : (
            <b>{title}</b>
          )}
        </Fragment>
      ))}
    </>
  );
}
