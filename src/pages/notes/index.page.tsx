import { Check, Plus, Search, PenLine, FileText, X } from "lucide-react";
import { useState } from "react";
import { notes as page } from "@/config/navigation";
import { useNotes } from "@/hooks/useNotes";
import Layout from "@/layouts/layout";
import { listNotes } from "@/server/notes";
import { newNote, plainText, type Note } from "@/utils/notes";
import Editor from "./components/Editor";
import styles from "./index.module.css";

export function getServerSideProps() {
  const initial = listNotes();
  return { props: { initial: initial.length ? initial : [newNote()] } };
}
export default function NotesPage({ initial }: { initial: Note[] }) {
  const {
    notes,
    note,
    edit,
    select,
    create,
    discard,
    deleting,
    saving,
    error,
    flush,
  } = useNotes(initial);
  const [query, setQuery] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const matches = notes.filter((n) =>
    [n.title, plainText(n.doc)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <Layout
      title={page.title}
      headerActions={
        error ? (
          "Chưa lưu"
        ) : saving || deleting ? (
          "Đang lưu…"
        ) : note.updated ? (
          <>
            <Check size={15} />
            Đã lưu
          </>
        ) : (
          "Bản nháp"
        )
      }
    >
      <div className={styles.page}>
        <div className={styles.heading}>
          <h1>Ghi chú</h1>
          <button
            className="primary"
            disabled={deleting}
            onClick={() => {
              create();
              setQuery("");
              setListOpen(false);
            }}
          >
            <Plus size={17} />
            Ghi chú mới
          </button>
        </div>
        {error && (
          <div className={styles.error} role="alert">
            {error}
            <button onClick={() => void flush()}>Thử lại</button>
          </div>
        )}
        <div className={styles.workspace} inert={deleting}>
          {listOpen && (
            <div className={styles.scrim} onClick={() => setListOpen(false)} />
          )}
          <div className={styles.list} data-open={listOpen}>
            <div className={styles.search}>
              <Search size={16} />
              <input
                type="search"
                placeholder="Tìm ghi chú…"
                aria-label="Tìm ghi chú"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                aria-label="Đóng danh sách"
                onClick={() => setListOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className={styles.items}>
              {matches.map((n) => {
                const preview = plainText(n.doc).trim();
                return (
                  <button
                    key={n.id}
                    aria-current={note.id === n.id}
                    onClick={() => {
                      select(n.id);
                      setListOpen(false);
                    }}
                  >
                    <strong>
                      {n.strokes.length ? (
                        <PenLine size={15} />
                      ) : (
                        <FileText size={15} />
                      )}
                      <span>{n.title.trim() || "Chưa đặt tên"}</span>
                    </strong>
                    <span>
                      {preview ||
                        (n.strokes.length
                          ? n.strokes.length + " nét vẽ"
                          : "Ghi chú trống")}
                    </span>
                    {n.updated > 0 && (
                      <small>
                        {new Date(n.updated).toLocaleString("vi-VN", {
                          timeZone: "Asia/Ho_Chi_Minh",
                          hour: "2-digit",
                          minute: "2-digit",
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                      </small>
                    )}
                  </button>
                );
              })}
              {!matches.length && <p>Không tìm thấy ghi chú.</p>}
            </div>
          </div>
          <Editor
            key={note.id}
            note={note}
            edit={edit}
            discard={discard}
            toggleList={() => setListOpen(true)}
          />
        </div>
      </div>
    </Layout>
  );
}
