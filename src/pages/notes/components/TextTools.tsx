import { useLanguage } from "@/i18n";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  CaseUpper,
  CaseLower,
  RemoveFormatting,
} from "lucide-react";
import { type Editor, useEditorState } from "@tiptap/react";
import { TextSelection } from "@tiptap/pm/state";
import styles from "../index.module.css";

function convert(editor: Editor, upper: boolean) {
  const { doc, selection, tr } = editor.state;
  const { from, to } = selection;
  const pieces: { start: number; end: number; text: string }[] = [];
  doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isText) return;
    const start = Math.max(from, pos);
    const end = Math.min(to, pos + node.nodeSize);
    const value = node.text!.slice(start - pos, end - pos);
    pieces.push({
      start,
      end,
      text: upper
        ? value.toLocaleUpperCase("vi")
        : value.toLocaleLowerCase("vi"),
    });
  });
  for (const { start, end, text } of pieces.reverse()) {
    if (text) tr.insertText(text, start, end);
  }
  tr.setSelection(TextSelection.create(tr.doc, from, tr.mapping.map(to)));
  editor.view.dispatch(tr);
  editor.commands.focus();
}

export default function TextTools({ editor }: { editor: Editor }) {
  const { t } = useLanguage();
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      heading: e.isActive("heading", { level: 1 })
        ? 1
        : e.isActive("heading", { level: 2 })
          ? 2
          : 0,
      empty: e.state.selection.empty,
      undo: e.can().undo(),
      redo: e.can().redo(),
      active: [
        "bold",
        "italic",
        "underline",
        "strike",
        "bulletList",
        "orderedList",
      ].filter((mark) => e.isActive(mark)),
    }),
  });
  const actions = [
    {
      mark: "bold",
      icon: Bold,
      title: t("In đậm (Ctrl+B)"),
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      mark: "italic",
      icon: Italic,
      title: t("In nghiêng (Ctrl+I)"),
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      mark: "underline",
      icon: Underline,
      title: t("Gạch chân (Ctrl+U)"),
      run: () => editor.chain().focus().toggleUnderline().run(),
    },
    {
      mark: "strike",
      icon: Strikethrough,
      title: t("Gạch ngang"),
      run: () => editor.chain().focus().toggleStrike().run(),
    },
    {
      mark: "bulletList",
      icon: List,
      title: t("Gạch đầu dòng"),
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      mark: "orderedList",
      icon: ListOrdered,
      title: t("Danh sách đánh số"),
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
  ];
  return (
    <div
      className={styles.tools}
      onMouseDown={(e) => {
        if ((e.target as Element).closest("button")) e.preventDefault();
      }}
    >
      <button
        title={t("Hoàn tác")}
        disabled={!state.undo}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Undo2 />
      </button>
      <button
        title={t("Làm lại")}
        disabled={!state.redo}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Redo2 />
      </button>
      <select
        aria-label={t("Kiểu đoạn")}
        value={state.heading}
        onChange={(e) => {
          const level = Number(e.target.value);
          if (level === 1 || level === 2)
            editor.chain().focus().setHeading({ level }).run();
          else editor.chain().focus().setParagraph().run();
        }}
      >
        <option value={0}>{t("Văn bản")}</option>
        <option value={1}>{t("Tiêu đề 1")}</option>
        <option value={2}>{t("Tiêu đề 2")}</option>
      </select>
      {actions.map(({ mark, title, icon: Icon, run }) => (
        <button
          key={mark}
          title={title}
          aria-pressed={state.active.includes(mark)}
          onClick={run}
        >
          <Icon />
        </button>
      ))}
      <button
        title={t("Chuyển vùng chọn thành chữ hoa")}
        disabled={state.empty}
        onClick={() => convert(editor, true)}
      >
        <CaseUpper />
      </button>
      <button
        title={t("Chuyển vùng chọn thành chữ thường")}
        disabled={state.empty}
        onClick={() => convert(editor, false)}
      >
        <CaseLower />
      </button>
      <button
        title={t("Xóa định dạng")}
        onClick={() =>
          editor.chain().focus().unsetAllMarks().clearNodes().run()
        }
      >
        <RemoveFormatting />
      </button>
    </div>
  );
}
