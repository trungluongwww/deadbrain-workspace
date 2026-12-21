import { useConfirm } from "@/components/ConfirmModal";
import { useLanguage } from "@/i18n";
import { useState } from "react";
import { ArrowUp, ArrowDown, Pencil, Trash2, Plus } from "lucide-react";
import FinanceLayout from "@/components/finance/FinanceLayout";
import styles from "@/components/finance/finance.module.css";
import { useWorkspace } from "@/hooks/useWorkspace";
import { saveReminders, useReminders } from "@/hooks/useReminders";
import { financeProps } from "@/server/financeProps";
import { keyOf, type SelectOption } from "@/utils/ledger";
import { randomId } from "@/utils/randomId";

export const getServerSideProps = financeProps;
const groups = {
  categories: "Danh mục giao dịch",
  reasons: "Lý do biến động tài sản",
  reminders: "Lời tự nhắc",
} as const;
type Group = keyof typeof groups;
export default function Settings() {
  const { t } = useLanguage();
  const [group, setGroup] = useState<Group>("categories");
  return (
    <FinanceLayout title={t("Cài đặt")}>
      <div className="heading">
        <h1>{t("Cài đặt")}</h1>
      </div>
      <div className={styles.tabs}>
        {(Object.keys(groups) as Group[]).map((k) => (
          <button
            key={k}
            aria-pressed={k === group}
            onClick={() => setGroup(k)}
          >
            {t(groups[k])}
          </button>
        ))}
      </div>
      {group === "reminders" ? (
        <ReminderSettings />
      ) : (
        <OptionManager key={group} group={group} />
      )}
    </FinanceLayout>
  );
}

function ReminderSettings() {
  const { t } = useLanguage();
  const saved = useReminders();
  const [draft, setDraft] = useState<string>();
  const [failed, setFailed] = useState(false);
  return (
    <article>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          try {
            saveReminders(
              (draft ?? saved)
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean)
                .join("\n"),
            );
            setDraft(undefined);
            setFailed(false);
          } catch {
            setFailed(true);
          }
        }}
      >
        <label>
          <b>{t("Lời tự nhắc")}</b>
          <textarea
            className={styles.reminderInput}
            rows={4}
            placeholder={t("Mỗi ngày tiến một bước nhỏ.")}
            value={draft ?? saved}
            onChange={(event) => setDraft(event.target.value)}
            aria-describedby="reminder-help"
          />
        </label>
        <p id="reminder-help">
          {t(
            "Mỗi dòng một câu. Để trống rồi lưu để ẩn. Chỉ lưu trên trình duyệt này.",
          )}
        </p>
        {failed && (
          <p role="alert">
            {t("Không thể lưu lời tự nhắc trên trình duyệt này.")}
          </p>
        )}
        <button className="primary" disabled={draft === undefined}>
          {t("Lưu")}
        </button>
      </form>
    </article>
  );
}

function OptionManager({ group }: { group: Exclude<Group, "reminders"> }) {
  const { t, optionLabel } = useLanguage();
  const ask = useConfirm();
  const {
    data: { settings, ledger },
    update,
  } = useWorkspace();
  const list = [...settings[group]].sort((a, b) => a.order - b.order);
  const [editing, edit] = useState<SelectOption>();
  const used = new Set(
    group === "categories"
      ? ledger.transactions.map((t) => t.categoryId)
      : ledger.snapshots.map((s) => s.reasonId),
  );
  function save(next: SelectOption[]) {
    update({
      settings: {
        ...settings,
        [group]: next.map((o, order) => ({ ...o, order })),
      },
    });
  }
  function move(i: number, j: number) {
    const next = [...list];
    next.splice(j, 0, ...next.splice(i, 1));
    save(next);
  }
  return (
    <article>
      <form
        key={editing?.id ?? "new"}
        className={styles.fields}
        onSubmit={(e) => {
          e.preventDefault();
          const label = String(
            new FormData(e.currentTarget).get("label"),
          ).trim();
          if (
            !label ||
            list.some(
              (o) => o.id !== editing?.id && keyOf(o.label) === keyOf(label),
            )
          )
            return alert(t("Tên trống hoặc đã tồn tại."));
          save(
            editing
              ? list.map((o) => (o.id === editing.id ? { ...o, label } : o))
              : [
                  ...list,
                  { id: randomId(), label, enabled: true, order: list.length },
                ],
          );
          e.currentTarget.reset();
          edit(undefined);
        }}
      >
        <label>
          {t(groups[group])}
          <input
            name="label"
            required
            autoFocus={!!editing}
            placeholder={t("Nhập tên lựa chọn")}
            defaultValue={editing?.label}
          />
        </label>
        {editing && (
          <button type="button" onClick={() => edit(undefined)}>
            {t("Hủy")}
          </button>
        )}
        <button className="primary">
          {editing ? (
            t("Lưu")
          ) : (
            <>
              <Plus size={16} />
              {t("Thêm")}
            </>
          )}
        </button>
      </form>
      <p>
        {t(
          "Tắt lựa chọn để ẩn khỏi biểu mẫu mới. Lịch sử vẫn giữ các giá trị đã dùng.",
        )}
      </p>
      {list.map((o, i) => (
        <div className={styles.option} key={o.id}>
          <b className={o.enabled ? "" : "muted"}>{optionLabel(o)}</b>
          <button
            disabled={!i}
            aria-label={t("Đưa lên") + " " + optionLabel(o)}
            onClick={() => move(i, i - 1)}
          >
            <ArrowUp size={16} />
          </button>
          <button
            disabled={i === list.length - 1}
            aria-label={t("Đưa xuống") + " " + optionLabel(o)}
            onClick={() => move(i, i + 1)}
          >
            <ArrowDown size={16} />
          </button>
          <button
            aria-pressed={o.enabled}
            className={o.enabled ? "green" : "muted"}
            onClick={() =>
              save(
                list.map((x) => (x === o ? { ...x, enabled: !o.enabled } : x)),
              )
            }
          >
            {o.enabled ? t("Đang bật") : t("Đã tắt")}
          </button>
          <button
            aria-label={t("Sửa") + " " + optionLabel(o)}
            onClick={() => edit(o)}
          >
            <Pencil size={16} />
          </button>
          <button
            aria-label={t("Xóa") + " " + optionLabel(o)}
            disabled={used.has(o.id)}
            title={used.has(o.id) ? t("Đã sử dụng trong lịch sử") : t("Xóa")}
            onClick={async () => {
              if (await ask(t("Xóa") + " " + optionLabel(o) + "?")) {
                save(list.filter((x) => x !== o));
                if (editing?.id === o.id) edit(undefined);
              }
            }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </article>
  );
}
