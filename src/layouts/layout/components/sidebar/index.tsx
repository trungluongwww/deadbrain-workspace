import { useLanguage } from "@/i18n";
import { HardDrive, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { brand } from "@/config/brand";
import { menuItems, todos } from "@/config/navigation";
import { useTodos } from "@/hooks/useTodos";
import styles from "../../index.module.css";

type Props = { onSearch: () => void; onNavigate: () => void };
export default function Sidebar({ onSearch, onNavigate }: Props) {
  const { t, translate } = useLanguage();
  const { pathname } = useRouter();
  const { tasks, loaded } = useTodos();
  const remaining = tasks.filter((task) => !task.done).length;
  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <Image src={brand.logo} alt="" width={36} height={36} unoptimized />
        {brand.name}
      </div>
      <button className={styles.search} onClick={onSearch}>
        <Search size={17} />
        {t("Tìm kiếm")}
        <kbd>Ctrl K</kbd>
      </button>
      {menuItems.map(({ href, title, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            href={href}
            shallow={pathname === href}
            key={href}
            className={active ? styles.nav + " " + styles.active : styles.nav}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
          >
            <Icon size={18} />
            {translate(title)}
            {href === todos.href && loaded && (
              <span
                className={styles.todoCount}
                title={remaining + " " + t("việc chưa hoàn thành", remaining)}
              >
                {remaining}
              </span>
            )}
          </Link>
        );
      })}
      <div className={styles.local}>
        <HardDrive size={16} aria-hidden="true" />
        {t("Lưu trên máy")}
      </div>
    </aside>
  );
}
