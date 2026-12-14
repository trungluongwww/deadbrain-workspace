import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import styles from "../../index.module.css";
export type BreadcrumbItem = { title: string; href?: string };
export default function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <>
      Không gian cá nhân
      {items.map(({ title, href }, index) => (
        <Fragment key={index}>
          <ChevronRight size={14} />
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
