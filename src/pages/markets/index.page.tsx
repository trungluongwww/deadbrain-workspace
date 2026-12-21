import { useEffect, useRef, useState } from "react";
import { Pencil, Plus, LayoutGrid, List } from "lucide-react";
import { useLanguage } from "@/i18n";
import Layout from "@/layouts/layout";
import { loadLists, saveLists } from "@/repositories/marketRepository";
import type { Watchlists, Watchlist } from "@/utils/markets";
import Editor, { type Mode } from "./Editor";
import Quotes from "./Quotes";
import Board from "./Board";
import s from "./index.module.css";
const preference = "deadbrain.markets.multi";

export default function Markets() {
  const { t, translate } = useLanguage();
  const [data, setData] = useState<Watchlists>();
  const [selected, select] = useState("");
  const [multi, setMulti] = useState(false);
  function changeView(value: boolean) {
    setMulti(value);
    try {
      localStorage.setItem(preference, String(value));
    } catch {
      /* Storage is optional. */
    }
  }
  const [mode, setMode] = useState<Mode>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      setMulti(localStorage.getItem(preference) === "true");
    } catch {
      /* Use detail view. */
    }
    const controller = new AbortController();
    loadLists(controller.signal)
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setError("Không tải được danh mục.");
      });
    return () => controller.abort();
  }, []);
  const current = data?.lists.find((l) => l.id === selected) ?? data?.lists[0];
  const activeTab = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeTab.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [current?.id, multi]);
  function edit(next?: Mode) {
    setError("");
    setMode(next);
  }
  function save(next?: Watchlist) {
    if (!data || busy) return;
    const lists =
      mode === "new" && next
        ? [...data.lists, next]
        : data.lists.flatMap((l) =>
            l.id !== current?.id ? [l] : next ? [next] : [],
          );
    return persist(lists, next?.id ?? "");
  }
  async function persist(lists: Watchlist[], active: string) {
    if (!data || busy) return;
    setBusy(true);
    setError("");
    try {
      if (!(await saveLists({ ...data, lists }))) {
        setError("Danh mục đã thay đổi ở tab khác. Hãy tải lại trang.");
        return;
      }
      setData({ revision: data.revision + 1, lists });
      select(active);
      edit();
    } catch {
      setError("Không lưu được danh sách.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Layout title={t("Thị trường")}>
      <section className={s.page}>
        <div className={s.row}>
          <h1>{t("Thị trường")}</h1>
          {current && (
            <div className={s.views}>
              <button
                aria-label={t("Chi tiết")}
                title={t("Chi tiết")}
                aria-pressed={!multi}
                onClick={() => changeView(false)}
              >
                <List size={16} />
              </button>
              <button
                aria-label={t("Nhiều danh mục")}
                title={t("Nhiều danh mục")}
                aria-pressed={multi}
                onClick={() => changeView(true)}
              >
                <LayoutGrid size={16} />
              </button>
            </div>
          )}
          {data && (
            <button
              className={s.secondary}
              disabled={busy || data.lists.length >= 100}
              onClick={() => edit("new")}
            >
              <Plus size={16} />
              {t("Tạo danh mục")}
            </button>
          )}
        </div>
        {error && !mode && (
          <div role="alert" className={s.warning}>
            {translate(error)}{" "}
            <button onClick={() => location.reload()}>{t("Thử lại")}</button>
          </div>
        )}
        {!data ? (
          !error && t("Đang tải…")
        ) : !current ? (
          <p className={s.empty}>{t("Tạo danh mục để bắt đầu theo dõi.")}</p>
        ) : multi ? (
          <>
            <Board
              lists={data.lists}
              busy={busy}
              reorder={(lists) => persist(lists, current.id)}
              open={(id) => {
                select(id);
                changeView(false);
              }}
              add={(id) => {
                select(id);
                edit("add");
              }}
            />
            <div className={s.source}>
              <span>
                Yahoo Finance · {t("Giá có thể trễ. Thời gian theo thiết bị.")}
              </span>
              <span>{t("Tự cập nhật theo phiên giao dịch")}</span>
            </div>
          </>
        ) : (
          <>
            <div className={s.tabs}>
              {data.lists.map((l) => (
                <button
                  key={l.id}
                  ref={l.id === current.id ? activeTab : undefined}
                  disabled={busy}
                  aria-pressed={l.id === current.id}
                  onClick={() => select(l.id)}
                >
                  {l.name}
                  <span>{l.items.length}</span>
                </button>
              ))}
              <button
                disabled={busy}
                className={s.icon}
                title={t("Sửa danh mục")}
                aria-label={t("Sửa danh mục")}
                onClick={() => edit("edit")}
              >
                <Pencil size={15} />
              </button>
            </div>
            <Quotes
              key={current.id}
              list={current}
              busy={busy}
              add={() => edit("add")}
              remove={(symbol) =>
                save({
                  ...current,
                  items: current.items.filter((i) => i.symbol !== symbol),
                })
              }
            />
          </>
        )}
        {mode && (
          <Editor
            mode={mode}
            lists={data!.lists}
            list={current}
            busy={busy}
            error={error}
            close={() => edit()}
            save={save}
          />
        )}
      </section>
    </Layout>
  );
}
