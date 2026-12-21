import { useConfirm } from "@/components/ConfirmModal";
import { useLanguage } from "@/i18n";
import { useEffect, useState, useRef } from "react";
import {
  FolderPlus,
  Plus,
  Pencil,
  Trash2,
  Play,
  ExternalLink,
  X,
  Search,
  Film,
} from "lucide-react";
import Layout from "@/layouts/layout";
import { youtube } from "@/config/navigation";
import { loadLibrary, saveLibrary } from "@/repositories/youtubeRepository";
import { removeAlbum, watchUrl, type Library } from "@/utils/youtube";
import { usePlayback } from "./Playback";
import Editor, { type Edit } from "./Editor";
import s from "./index.module.css";

export default function YoutubePage() {
  const { t, translate } = useLanguage();
  const ask = useConfirm();
  const [data, setData] = useState<Library>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [edit, setEdit] = useState<Edit>();
  const {
    selected,
    setSelected,
    search,
    setSearch,
    playing,
    setPlaying,
    current,
    visible,
    next,
    setSlot,
    updateLibrary,
  } = usePlayback();
  const player = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let active = true;
    loadLibrary()
      .then((d) => {
        if (active) {
          setData(d);
          updateLibrary(d);
        }
      })
      .catch(() => {
        if (active) setError("Không tải được thư viện.");
      });
    return () => {
      active = false;
    };
  }, [updateLibrary]);
  useEffect(() => {
    if (playing) player.current?.scrollIntoView({ block: "nearest" });
  }, [playing, !!data]);
  function show(next?: Edit) {
    setEdit(next);
    setError("");
  }
  async function save(next: Library) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (!(await saveLibrary(next))) {
        setError(
          "Thư viện đã thay đổi ở tab khác. Hãy tải lại trang trước khi sửa tiếp.",
        );
        return;
      }
      setData({ ...next, revision: next.revision + 1 });
      updateLibrary(next);
      if (edit?.kind === "video") setSearch("");
      show();
    } catch {
      setError("Không lưu được thư viện. Hãy thử lại.");
    } finally {
      setBusy(false);
    }
  }
  if (!data)
    return (
      <Layout title={youtube.title}>
        <section>
          {error ? (
            <div role="alert">
              {translate(error)}{" "}
              <button onClick={() => location.reload()}>{t("Thử lại")}</button>
            </div>
          ) : (
            t("Đang tải thư viện…")
          )}
        </section>
      </Layout>
    );
  const { albums, videos } = data;
  const album = albums.find((a) => a.id === selected);
  const names = new Map(albums.map((a) => [a.id, a.name]));
  const counts = new Map<string, number>();
  for (const video of videos)
    for (const id of video.albumIds.length ? video.albumIds : ["none"])
      counts.set(id, (counts.get(id) ?? 0) + 1);
  const filters = [
    { id: "all", name: t("Tất cả video") },
    { id: "none", name: t("Chưa phân loại") },
    ...albums,
  ];
  return (
    <Layout title={youtube.title}>
      <section className={s.page}>
        <div className={s.row}>
          <div className={s.intro}>
            <h1>YouTube</h1>
            <span className="muted">
              {videos.length} {t("video yêu thích", videos.length)} ·{" "}
              {albums.length} {t("album", albums.length)}
            </span>
          </div>
          <button
            className={s.secondary}
            disabled={busy}
            onClick={() => show({ kind: "album" })}
          >
            <FolderPlus size={17} />
            {t("Tạo album")}
          </button>
          <button
            className="primary"
            disabled={busy}
            onClick={() => show({ kind: "video" })}
          >
            <Plus size={17} />
            {t("Thêm video")}
          </button>
        </div>
        {current && (
          <div ref={player} className={s.player}>
            <div ref={setSlot} className={s.slot} />
            <div className={s.row}>
              <h2>
                {current.title}
                {next && (
                  <small className={s.upNext}>
                    {t("Tiếp theo ·")} {next.title}
                  </small>
                )}
              </h2>
              <a
                href={watchUrl(current.id)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("Mở trên YouTube")} <ExternalLink size={15} />
              </a>
              <button
                aria-label={t("Đóng trình phát")}
                onClick={() => setPlaying("")}
              >
                <X size={19} />
              </button>
            </div>
          </div>
        )}
        <div className={s.filters}>
          {filters.map((a) => (
            <button
              key={a.id}
              aria-pressed={selected === a.id}
              onClick={() => setSelected(a.id)}
            >
              {a.name}{" "}
              <span>
                {a.id === "all" ? videos.length : (counts.get(a.id) ?? 0)}
              </span>
            </button>
          ))}
        </div>
        <div className={s.row}>
          <label className={s.search}>
            <Search size={17} />
            <input
              type="search"
              placeholder={t("Tìm video theo tiêu đề")}
              aria-label={t("Tìm video theo tiêu đề")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          {album && (
            <>
              <button
                disabled={busy}
                onClick={() => show({ kind: "album", album })}
              >
                <Pencil size={15} />
                {t("Đổi tên")}
              </button>
              <button
                disabled={busy}
                onClick={async () => {
                  if (
                    await ask(
                      t("Xóa album “") +
                        album.name +
                        t("”? Các video vẫn được giữ trong thư viện."),
                    )
                  )
                    save(removeAlbum(data, album.id));
                }}
              >
                <Trash2 size={15} />
                {t("Xóa album")}
              </button>
            </>
          )}
        </div>
        {!edit && error && (
          <div className={s.error} role="alert">
            {translate(error)}
          </div>
        )}
        <div className={s.grid}>
          {visible.map((v) => (
            <div className={s.card} key={v.id}>
              <button
                className={s.open}
                aria-pressed={playing === v.id}
                onClick={() =>
                  playing === v.id
                    ? player.current?.scrollIntoView({ block: "nearest" })
                    : setPlaying(v.id)
                }
              >
                <span className={s.cover}>
                  <img
                    loading="lazy"
                    src={"https://i.ytimg.com/vi/" + v.id + "/hqdefault.jpg"}
                    alt=""
                  />
                  <Play size={36} fill="currentColor" />
                </span>
                <strong>{v.title}</strong>
              </button>
              <div className={s.row}>
                <small>
                  {v.albumIds.map((id) => names.get(id)).join(" · ") ||
                    t("Chưa phân loại")}
                </small>
                <button
                  disabled={busy}
                  title={t("Sửa video")}
                  aria-label={t("Sửa") + " " + v.title}
                  onClick={() => show({ kind: "video", video: v })}
                >
                  <Pencil size={16} />
                </button>
                <button
                  disabled={busy}
                  title={t("Xóa video")}
                  aria-label={t("Xóa") + " " + v.title}
                  onClick={async () => {
                    if (
                      await ask(
                        t("Xóa “") +
                          v.title +
                          t("” khỏi thư viện và mọi album?"),
                      )
                    )
                      save({
                        ...data,
                        videos: videos.filter((item) => item.id !== v.id),
                      });
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
        {!visible.length && (
          <div className={s.empty}>
            <Film size={32} />
            {search.trim()
              ? t("Không tìm thấy video phù hợp.")
              : !videos.length
                ? t("Chọn “Thêm video” để lưu link YouTube đầu tiên.")
                : t("Chưa có video trong mục này.")}
          </div>
        )}
        {edit && (
          <Editor
            edit={edit}
            data={data}
            selected={selected}
            close={() => show()}
            save={save}
            busy={busy}
            error={translate(error)}
          />
        )}
      </section>
    </Layout>
  );
}
