import { useLanguage } from "@/i18n";
import { useState, useRef, useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { PenLine, Type, Trash2, PanelLeft, Plus, Minus } from "lucide-react";
import { canvasWidth, type Note } from "@/utils/notes";
import { Ink, DrawTools, useDrawing } from "./Drawing";
import TextTools from "./TextTools";
import styles from "../index.module.css";

type Props = {
  note: Note;
  edit: (patch: Partial<Pick<Note, "title" | "doc" | "strokes">>) => void;
  discard: () => void;
  toggleList: () => void;
};
const extensions = [
  StarterKit.configure({
    link: false,
    blockquote: false,
    horizontalRule: false,
    code: false,
    codeBlock: false,
    heading: { levels: [1, 2] },
  }),
];

export default function Editor({ note, edit, discard, toggleList }: Props) {
  const { t } = useLanguage();
  const [drawing, setDrawing] = useState(false);
  const [scale, setScale] = useState(1);
  const [zoom, setZoom] = useState<number>();
  const viewport = useRef<HTMLDivElement>(null);
  const editor = useEditor({
    extensions,
    immediatelyRender: false,
    content: note.doc,
    editorProps: {
      attributes: {
        "aria-label": t("Nội dung ghi chú"),
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor }) => edit({ doc: editor.getJSON() }),
  });
  const ink = useDrawing(note.strokes, (strokes) => edit({ strokes }));
  const ratio = zoom ?? scale;
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setScale(Math.min(1, entry.contentRect.width / canvasWidth)),
    );
    observer.observe(viewport.current!);
    return () => observer.disconnect();
  }, []);
  function changeMode(next: boolean) {
    if (next) window.getSelection()?.removeAllRanges();
    editor?.setEditable(!next, false);
    setDrawing(next);
    if (!next) editor?.commands.focus();
  }
  const bottom = note.strokes.reduce(
    (max, stroke) =>
      stroke.points.reduce((n, p) => Math.max(n, p[1] + stroke.width), max),
    0,
  );
  return (
    <div className={styles.editor}>
      <div className={styles.title}>
        <button
          className={styles.listButton}
          aria-label={t("Danh sách ghi chú")}
          onClick={toggleList}
        >
          <PanelLeft />
        </button>
        <input
          aria-label={t("Tiêu đề ghi chú")}
          maxLength={250}
          placeholder={t("Chưa đặt tên")}
          value={note.title}
          onChange={(e) => edit({ title: e.target.value })}
        />
        <div className={styles.modes}>
          <button aria-pressed={!drawing} onClick={() => changeMode(false)}>
            <Type />
            {t("Văn bản")}
          </button>
          <button aria-pressed={drawing} onClick={() => changeMode(true)}>
            <PenLine />
            {t("Vẽ")}
          </button>
        </div>
        <button
          title={t("Xóa ghi chú")}
          className={styles.trash}
          onClick={discard}
        >
          <Trash2 />
        </button>
      </div>
      {drawing ? (
        <DrawTools drawing={ink} />
      ) : editor ? (
        <TextTools editor={editor} />
      ) : (
        <div className={styles.tools} />
      )}
      <div className={styles.viewport} ref={viewport}>
        <div
          className={styles.paper}
          style={{ width: canvasWidth, zoom: ratio }}
        >
          <EditorContent
            editor={editor}
            className={styles.document}
            data-empty={editor?.isEmpty && !drawing && !note.strokes.length}
            style={
              {
                "--empty-note": JSON.stringify(
                  t("Bắt đầu viết hoặc chọn Vẽ để phác thảo…"),
                ),
                "--page-height": Math.max(1020, bottom) + "px",
              } as React.CSSProperties
            }
          />
          <Ink drawing={ink} enabled={drawing} />
        </div>
      </div>
      <div className={styles.foot}>
        <span>
          {drawing
            ? ink.tool === "eraser"
              ? t("Chạm vào nét muốn xóa")
              : ink.tool === "ellipse" || ink.tool === "rectangle"
                ? t("Giữ Shift để vẽ tròn hoặc vuông")
                : t("Kéo trên giấy để vẽ")
            : t("Văn bản")}
        </span>
        <button
          title={t("Thu nhỏ")}
          disabled={ratio <= 0.3}
          onClick={() => setZoom(Math.max(0.3, ratio - 0.1))}
        >
          <Minus />
        </button>
        <button title={t("Vừa chiều rộng")} onClick={() => setZoom(undefined)}>
          {Math.round(ratio * 100)}%
        </button>
        <button
          title={t("Phóng to")}
          disabled={ratio >= 2}
          onClick={() => setZoom(Math.min(2, ratio + 0.1))}
        >
          <Plus />
        </button>
      </div>
    </div>
  );
}
