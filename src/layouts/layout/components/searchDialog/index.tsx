import { ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { menuItems } from "@/config/navigation";
import styles from "../../index.module.css";

type Props = { onClose: () => void; onNavigate: () => void };
export default function SearchDialog({ onClose, onNavigate }: Props) {
  const [query, setQuery] = useState("");
  const { pathname } = useRouter();
  const destinations = menuItems.flatMap((item) => [
    item,
    ...(item.links ?? []),
  ]);
  return (
    <div
      className="veil"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true">
        <header>
          <h2>Tìm kiếm</h2>
          <button aria-label="Đóng" onClick={onClose}>
            <X size={20} />
          </button>
        </header>
        <input
          autoFocus
          placeholder="Tìm trang hoặc tab…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {destinations
          .filter((d) =>
            d.title.toLowerCase().includes(query.trim().toLowerCase()),
          )
          .map(({ title, href }) => (
            <Link
              key={title + href}
              className={styles.result}
              href={href}
              shallow={pathname === href.split("?")[0]}
              onClick={onNavigate}
            >
              {title}
              <ChevronRight size={15} />
            </Link>
          ))}
      </div>
    </div>
  );
}
