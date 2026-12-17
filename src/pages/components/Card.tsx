import { useLanguage } from "@/i18n";
import { useState } from "react";
import {
  ChartNoAxesCombined,
  NotebookPen,
  ArrowLeftRight,
  ListChecks,
  Wallet,
  Hash,
  Plus,
  GripVertical,
  Ellipsis,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { day, row, type Block, type Entry } from "@/utils/workspace";
import Chart, { amount, shortDate } from "./Chart";
export const icons = {
  tracker: ChartNoAxesCombined,
  note: NotebookPen,
  transfer: ArrowLeftRight,
  list: ListChecks,
  expense: Wallet,
  number: Hash,
};
export default function Card({
  block,
  update,
  settings,
  edit,
  history,
  move,
}: {
  block: Block;
  update: (block: Block) => void;
  settings: () => void;
  edit: (entry?: Entry) => void;
  history: () => void;
  move: (id: string) => void;
}) {
  const { t, locale } = useLanguage();
  const { kind, entries, unit } = block;
  const Icon = icons[kind];
  const [month, setMonth] = useState(day().slice(0, 7));
  const [over, setOver] = useState(false);
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const visible =
    kind === "expense"
      ? sorted.filter((e) => e.date.startsWith(month))
      : sorted;
  const count = entries.filter((e) => e.done).length;
  return (
    <article
      className={kind + (over ? " over" : "")}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        move(e.dataTransfer.getData("text/plain"));
      }}
    >
      <header>
        <span className="tile">
          <Icon size={19} />
        </span>
        <h2>{block.title}</h2>
        <div
          className="drag"
          draggable
          onDragStart={(e) => e.dataTransfer.setData("text/plain", block.id)}
          title={t("Kéo để sắp xếp")}
        >
          <GripVertical size={17} />
        </div>
        {kind !== "note" && (
          <button
            aria-label={t("Thêm vào") + " " + block.title}
            onClick={() => edit()}
          >
            <Plus size={19} />
          </button>
        )}
        <button
          aria-label={t("Tùy chỉnh") + " " + block.title}
          onClick={settings}
        >
          <Ellipsis size={19} />
        </button>
      </header>
      {kind === "note" ? (
        <>
          <div className="hills" />
          <textarea
            aria-label={block.title}
            placeholder={t("Viết ghi chú…")}
            value={block.body}
            onChange={(e) => update({ ...block, body: e.target.value })}
          />
        </>
      ) : kind === "list" ? (
        <>
          <div className="progress">
            <div>
              <i style={{ width: (count / entries.length || 0) * 100 + "%" }} />
            </div>
            {count}/{entries.length}
          </div>
          {entries.map((item) => (
            <div className="task" key={item.id}>
              <button
                role="checkbox"
                aria-checked={item.done}
                aria-label={item.label}
                onClick={() =>
                  update({
                    ...block,
                    entries: entries.map((e) =>
                      e === item ? { ...e, done: !e.done } : e,
                    ),
                  })
                }
              >
                {item.done && <Check size={14} />}
              </button>
              <button onClick={() => edit(item)}>{item.label}</button>
            </div>
          ))}
          <form
            className="quick"
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.currentTarget.elements.namedItem(
                "task",
              ) as HTMLInputElement;
              if (input.value.trim()) {
                update({
                  ...block,
                  entries: [...entries, row(input.value.trim())],
                });
                input.value = "";
              }
            }}
          >
            <button>
              <Plus size={16} />
            </button>
            <input name="task" placeholder={t("Thêm công việc")} />
          </form>
        </>
      ) : (
        <>
          {kind === "expense" && (
            <div className="summary">
              <strong>
                {amount(
                  visible.reduce((a, b) => a + b.value, 0),
                  unit,
                  locale,
                )}
              </strong>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </div>
          )}
          {!visible.length ? (
            <button className="empty" onClick={() => edit()}>
              <Plus />
              {t("Thêm dữ liệu")}
            </button>
          ) : kind === "tracker" || kind === "number" ? (
            <Chart
              entries={sorted}
              unit={unit}
              numberOnly={kind === "number"}
              edit={edit}
            />
          ) : (
            visible
              .reverse()
              .slice(0, 5)
              .map((item) => {
                const positive = kind === "transfer" && item.value > 0;
                return (
                  <button
                    className="record"
                    key={item.id}
                    onClick={() => edit(item)}
                  >
                    <span className={positive ? "in" : "out"}>
                      {positive ? (
                        <ArrowDownLeft size={17} />
                      ) : (
                        <ArrowUpRight size={17} />
                      )}
                    </span>
                    <b>{item.label}</b>
                    <small>{shortDate(item.date)}</small>
                    <strong className={positive ? "green" : ""}>
                      {positive ? "+" : ""}
                      {amount(item.value, unit, locale)}
                    </strong>
                  </button>
                );
              })
          )}
          {entries.length > 0 && (
            <button className="history" onClick={history}>
              {t("Xem tất cả")} ({entries.length})
            </button>
          )}
        </>
      )}
    </article>
  );
}
