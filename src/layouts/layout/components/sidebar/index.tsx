import { HardDrive, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { menuItems } from "@/config/navigation";
import styles from "../../index.module.css";

type Props = { onSearch: () => void; onNavigate: () => void };
export default function Sidebar({ onSearch, onNavigate }: Props) {
  const { pathname } = useRouter();
  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <span className={styles.logo}>
          <i />
          <i />
          <i />
        </span>
        Pebble
      </div>
      <button className={styles.search} onClick={onSearch}>
        <Search size={17} />
        Tìm kiếm<kbd>Ctrl K</kbd>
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
            {title}
          </Link>
        );
      })}
      <div className={styles.local}>
        <HardDrive size={17} />
        Lưu trên máy
        <span />
      </div>
    </aside>
  );
}
