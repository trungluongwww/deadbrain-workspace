import { Check } from "lucide-react";
import { useRouter } from "next/router";
import { useState } from "react";
import { assets } from "@/config/navigation";
import { useWorkspace } from "@/hooks/useWorkspace";
import Layout from "@/layouts/layout";
import { read } from "@/server/database";
import type { Workspace } from "@/utils/workspace";
import Expenses from "./components/Expenses";
import AssetsHeader from "./components/AssetsHeader";
import Records from "./components/Records";
import styles from "./index.module.css";

export function getServerSideProps() {
  return { props: { initial: read() } };
}

export default function AssetsPage({ initial }: { initial: Workspace }) {
  const router = useRouter();
  const { ledger, setLedger, status, retry } = useWorkspace(initial);
  const [importVersion, setImportVersion] = useState(0);
  const active =
    assets.links.find((link) => link.id === router.query.tab) ??
    assets.links[0];
  return (
    <Layout
      title={assets.title}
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
      <section className={styles.finance}>
        <AssetsHeader
          ledger={ledger}
          onImport={(data) => {
            setLedger(data);
            setImportVersion((v) => v + 1);
            void router.replace(assets.href, undefined, { shallow: true });
          }}
        >
          <div className={styles.tabs}>
            {assets.links.map(({ title, href, icon: Icon, id }) => (
              <button
                key={id}
                aria-pressed={active.id === id}
                onClick={() =>
                  void router.push(href, undefined, { shallow: true })
                }
              >
                <Icon size={17} />
                {title}
              </button>
            ))}
          </div>
        </AssetsHeader>
        {active.id === "expenses" ? (
          <Expenses ledger={ledger} save={setLedger} />
        ) : (
          <Records
            key={active.href + importVersion}
            ledger={ledger}
            save={setLedger}
            tx={active.id === "transactions"}
          />
        )}
      </section>
    </Layout>
  );
}
