import { useLanguage } from "@/i18n";
import { useState, useRef, useEffect } from "react";
import { X } from "lucide-react";
import { randomId } from "@/utils/randomId";
import {
  parseVideoId,
  watchUrl,
  type Library,
  type Video,
} from "@/utils/youtube";
import { fetchTitle } from "@/repositories/youtubeRepository";
import s from "./index.module.css";

export type Edit =
  | { kind: "album"; album?: Library["albums"][number] }
  | { kind: "video"; video?: Video };

export default function Editor({
  edit,
  data,
  selected,
  close,
  save,
  busy,
  error,
}: {
  edit: Edit;
  data: Library;
  selected: string;
  close: () => void;
  save: (data: Library) => void;
  busy: boolean;
  error: string;
}) {
  const { t, translate } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const album = edit.kind === "album" ? edit.album : undefined;
  const video = edit.kind === "video" ? edit.video : undefined;
  const [link, setLink] = useState(video ? watchUrl(video.id) : "");
  const [title, setTitle] = useState(video?.title ?? album?.name ?? "");
  const [message, setMessage] = useState("");
  const id = parseVideoId(link);
  const duplicate = !video && data.videos.find((v) => v.id === id);
  const invalid =
    edit.kind === "album"
      ? data.albums.some(
          (a) =>
            a.id !== album?.id &&
            a.name.toLowerCase() === title.trim().toLowerCase(),
        )
        ? t("Tên album đã tồn tại.")
        : ""
      : duplicate
        ? t(
            "Video đã có trong thư viện. Chọn Sửa trên video để thay đổi album.",
          )
        : link && !id
          ? t("Link YouTube không hợp lệ.")
          : "";
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!id || video || duplicate) return;
    const controller = new AbortController();
    const { signal } = controller;
    setMessage("Đang lấy tiêu đề…");
    const timer = setTimeout(async () => {
      try {
        const result = await fetchTitle(id, signal);
        if (!signal.aborted) {
          setTitle((old) => old || result);
          setMessage("");
        }
      } catch {
        if (!signal.aborted)
          setMessage("Không lấy được tiêu đề. Bạn có thể tự nhập bên dưới.");
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, video, duplicate]);
  return (
    <dialog
      ref={dialog}
      className={s.dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      aria-labelledby="editor-title"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (busy || invalid || !title.trim()) return;
          if (edit.kind === "album") {
            const name = title.trim();
            save({
              ...data,
              albums: album
                ? data.albums.map((a) =>
                    a.id === album.id ? { ...a, name } : a,
                  )
                : [...data.albums, { id: randomId(), name }],
            });
          } else if (id) {
            const next = {
              id,
              title: title.trim(),
              addedAt: video?.addedAt ?? Date.now(),
              albumIds: new FormData(e.currentTarget)
                .getAll("album")
                .map(String),
            };
            save({
              ...data,
              videos: video
                ? data.videos.map((v) => (v.id === id ? next : v))
                : [next, ...data.videos],
            });
          }
        }}
      >
        <div className={s.row}>
          <h2 id="editor-title">
            {edit.kind === "album"
              ? album
                ? t("Đổi tên album")
                : t("Tạo album")
              : video
                ? t("Sửa video")
                : t("Thêm video")}
          </h2>
          <button
            type="button"
            disabled={busy}
            aria-label={t("Đóng")}
            onClick={close}
          >
            <X size={18} />
          </button>
        </div>
        {edit.kind === "video" && (
          <label>
            {t("Link YouTube")}
            <input
              required
              readOnly={!!video}
              value={link}
              placeholder="https://youtu.be/…"
              onChange={(e) => {
                if (parseVideoId(e.target.value) !== id) {
                  setTitle("");
                  setMessage("");
                }
                setLink(e.target.value);
              }}
            />
          </label>
        )}
        {message && <small role="status">{translate(message)}</small>}
        <label>
          {edit.kind === "album" ? t("Tên album") : t("Tiêu đề")}
          <input
            required
            maxLength={edit.kind === "album" ? 80 : 250}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        {edit.kind === "video" && data.albums.length > 0 && (
          <fieldset>
            <legend>Album</legend>
            {data.albums.map((a) => (
              <label key={a.id}>
                <input
                  type="checkbox"
                  name="album"
                  value={a.id}
                  defaultChecked={
                    video ? video.albumIds.includes(a.id) : selected === a.id
                  }
                />
                {a.name}
              </label>
            ))}
          </fieldset>
        )}
        {(invalid || error) && (
          <div role="alert" className={s.error}>
            {invalid || error}
          </div>
        )}
        <button
          className="primary"
          disabled={
            busy || !!invalid || !title.trim() || (edit.kind === "video" && !id)
          }
        >
          {busy ? t("Đang lưu…") : t("Lưu")}
        </button>
      </form>
    </dialog>
  );
}
