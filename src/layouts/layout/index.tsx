import Head from "next/head";
import { useEffect, useState, type ReactNode } from "react";
import { brand } from "@/config/brand";
import { Quote } from "lucide-react";
import { useReminders } from "@/hooks/useReminders";
import { useLanguage } from "@/i18n";
import type { BreadcrumbItem } from "./components/breadcrumb";
import Header from "./components/header";
import Sidebar from "./components/sidebar";
import SearchDialog from "./components/searchDialog";
import styles from "./index.module.css";

type Props = {
  title: string;
  breadcrumbItems?: BreadcrumbItem[];
  headerActions?: ReactNode;
  children: ReactNode;
};
export default function Layout({
  title,
  breadcrumbItems,
  headerActions,
  children,
}: Props) {
  const [toggled, setToggled] = useState(false);
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") setSearching(false);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearching(true);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  function onNavigate() {
    setSearching(false);
    if (window.innerWidth <= 800) setToggled(false);
  }
  return (
    <div className={[styles.shell, toggled ? styles.toggle : ""].join(" ")}>
      <Head>
        <title>{title + " · " + brand.name}</title>
        <link rel="icon" type="image/svg+xml" href={brand.logo} />
      </Head>
      <Sidebar onSearch={() => setSearching(true)} onNavigate={onNavigate} />
      {toggled && (
        <div className={styles.shade} onClick={() => setToggled(false)} />
      )}
      <main className={styles.content}>
        <Header
          breadcrumbItems={breadcrumbItems ?? [{ title }]}
          onToggle={() => setToggled((v) => !v)}
        >
          {headerActions}
        </Header>
        <Reminders />
        {children}
      </main>
      {searching && (
        <SearchDialog
          onClose={() => setSearching(false)}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}

function Reminders() {
  const { t } = useLanguage();
  const text = useReminders();
  if (!text) return null;
  return (
    <aside className={styles.reminders} aria-label={t("Lời tự nhắc")}>
      <Quote size={18} aria-hidden="true" />
      <div>{text}</div>
    </aside>
  );
}
