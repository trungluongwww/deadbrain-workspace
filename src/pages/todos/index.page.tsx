import { useConfirm } from "@/components/ConfirmModal";
import { useLanguage } from "@/i18n";
import { useState, useRef, type FormEvent } from "react";
import {
  BellRing,
  Bell,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  Clock3,
  ListChecks,
  Check,
  X,
  CalendarPlus,
  CalendarDays,
} from "lucide-react";
import Calendar from "./Calendar";
import Layout from "@/layouts/layout";
import { todos } from "@/config/navigation";
import { useTodos } from "@/hooks/useTodos";
import { randomId } from "@/utils/randomId";
import { monthTasks, overdue, type Todo } from "@/utils/todos";
import styles from "./index.module.css";

function localTime(ms: number) {
  const date = new Date(ms);
  return new Date(ms - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function TaskForm({
  task,
  close,
  onAdd,
}: {
  task?: Todo;
  close?: () => void;
  onAdd?: (deadline: number | null) => void;
}) {
  const { t: trans } = useLanguage();
  const { tasks, save, saving, loaded, now } = useTodos();
  const [title, setTitle] = useState(task?.title ?? "");
  const [time, setTime] = useState(
    task?.deadline != null ? localTime(task.deadline) : "",
  );
  const late = task && overdue(task, now);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const deadline = time ? new Date(time).getTime() : null;
    const fields = { title: title.trim(), deadline };
    if (
      !fields.title ||
      (late && (deadline === null || deadline <= Date.now()))
    )
      return;
    const next = task
      ? tasks.map((t) => (t.id === task.id ? { ...t, ...fields } : t))
      : [
          {
            ...fields,
            id: randomId(),
            done: false,
          },
          ...tasks,
        ];
    if (await save(next)) {
      setTitle("");
      setTime("");
      close?.();
      onAdd?.(deadline);
    }
  }
  return (
    <form className={styles.form} onSubmit={submit}>
      <input
        aria-label={trans("Tên công việc")}
        placeholder={trans("Bạn cần làm gì?")}
        autoFocus={!!task}
        maxLength={240}
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        disabled={saving}
      />
      <input
        type="datetime-local"
        aria-label={trans("Hạn hoàn thành")}
        required={late}
        min={late ? localTime(now + 60000) : undefined}
        max="9999-12-31T23:59"
        value={time}
        onChange={(e) => setTime(e.target.value)}
        disabled={saving}
      />
      <button className="primary" disabled={!loaded || saving || !title.trim()}>
        {task ? <Check size={17} /> : <Plus size={17} />}
        {task ? trans("Lưu") : trans("Thêm việc")}
      </button>
      {close && (
        <button type="button" aria-label={trans("Hủy sửa")} onClick={close}>
          <X size={18} />
        </button>
      )}
    </form>
  );
}

export default function Todos() {
  const { t: trans, translate, locale } = useLanguage();
  const ask = useConfirm();
  const { tasks, save, now, late, alarm, loaded, saving, error, refresh } =
    useTodos();
  const [edit, setEdit] = useState("");
  const [filter, setFilter] = useState("Tất cả");
  const [drag, setDrag] = useState<string>();
  const [target, setTarget] = useState<string>();
  const list = useRef<HTMLUListElement>(null);
  const done = tasks.filter((t) => t.done).length;
  const filters: Record<string, Todo[]> = {
    "Tất cả": tasks,
    "Cần làm": tasks.filter((t) => !t.done),
    "Quá hạn": tasks.filter((t) => overdue(t, now)),
    "Đã xong": tasks.filter((t) => t.done),
  };
  const [calendar, setCalendar] = useState(true);
  const [month, setMonth] = useState(() => new Date());
  const [day, setDay] = useState<number>();
  const agenda = useRef<HTMLDivElement>(null);
  const schedule =
    calendar && loaded ? monthTasks(filters[filter], month) : null;
  const visible = schedule
    ? day
      ? schedule.days[day - 1]
      : schedule.days.flat().concat(schedule.undated)
    : filters[filter];
  function changeMonth(date: Date) {
    setMonth(date);
    setDay(undefined);
    setEdit("");
  }
  function move(from: string, to?: string) {
    const ids = visible.map((t) => t.id);
    const a = ids.indexOf(from),
      b = to ? ids.indexOf(to) : -1;
    if (a < 0 || b < 0 || a === b) return;
    const ordered = visible.slice();
    ordered.splice(b, 0, ordered.splice(a, 1)[0]);
    let i = 0;
    const selected = new Set(visible);
    void save(tasks.map((t) => (selected.has(t) ? ordered[i++] : t)));
  }
  function update(task: Todo) {
    void save(tasks.map((t) => (t.id === task.id ? task : t)));
  }
  return (
    <Layout title={todos.title}>
      <section className={styles.page}>
        <div className={styles.top}>
          <div>
            <h1>{todos.title}</h1>
            <div className={styles.stats}>
              <progress
                max={tasks.length || 1}
                value={done}
                aria-label={trans("Tiến độ")}
              />
              {done}/{tasks.length} {trans("việc đã xong", tasks.length)}
            </div>
          </div>
          <button
            className={styles.sound}
            onClick={alarm.test}
            disabled={alarm.ready && late > 0}
          >
            <Bell size={16} />
            {!alarm.ready
              ? trans("Bật và thử chuông")
              : late
                ? trans("Đang báo")
                : trans("Thử chuông")}
          </button>
        </div>
        {alarm.failed && (
          <p role="alert">
            {trans(
              "Không bật được chuông. Hãy kiểm tra quyền âm thanh của trình duyệt.",
            )}
          </p>
        )}
        {late > 0 && (
          <div role="alert" className={styles.alert}>
            <BellRing size={21} />
            <div>
              <strong>
                {late} {trans("việc quá hạn", late)}
              </strong>
              <div>
                {alarm.ready
                  ? trans("Chuông lặp mỗi 5 giây.")
                  : trans("Nhấn bật chuông để nghe nhắc hạn.")}{" "}
                {trans(
                  "Đánh dấu xong hoặc dời hạn cho từng việc để dừng chuông.",
                )}
              </div>
            </div>
            <button
              onClick={() => {
                setCalendar(false);
                setEdit("");
                setFilter("Quá hạn");
              }}
            >
              {trans("Xem ngay")}
            </button>
          </div>
        )}
        <div className={styles.composer}>
          <TaskForm
            onAdd={(deadline) => {
              setFilter("Tất cả");
              if (calendar)
                changeMonth(deadline === null ? month : new Date(deadline));
            }}
          />
          <div className={styles.tip}>
            <Clock3 size={14} />{" "}
            {trans(
              "Đặt ngày giờ để được nhắc mỗi 5 giây khi quá hạn. Có thể để trống.",
            )}
          </div>
        </div>
        {error && (
          <div className={styles.alert} role="alert">
            {translate(error)}
            <button onClick={refresh}>{trans("Tải lại")}</button>
          </div>
        )}
        <div className={styles.filters}>
          {Object.entries(filters).map(([name, items]) => (
            <button
              key={name}
              aria-pressed={name === filter}
              onClick={() => {
                setFilter(name);
                setEdit("");
              }}
            >
              {translate(name)}
              <span>{items.length}</span>
            </button>
          ))}
          <div
            className={styles.views}
            role="group"
            aria-label={trans("Chế độ hiển thị")}
          >
            <button aria-pressed={calendar} onClick={() => setCalendar(true)}>
              <CalendarDays size={16} /> {trans("Lịch")}
            </button>
            <button aria-pressed={!calendar} onClick={() => setCalendar(false)}>
              <ListChecks size={16} /> {trans("Danh sách")}
            </button>
          </div>
        </div>
        {schedule && (
          <Calendar
            month={month}
            days={schedule.days}
            selected={day}
            now={now}
            onMonth={changeMonth}
            onDay={(value) => {
              setDay(value);
              setEdit("");
              if (value)
                requestAnimationFrame(() =>
                  agenda.current?.scrollIntoView({ block: "nearest" }),
                );
            }}
          />
        )}
        <div ref={agenda}>
          {!visible.length ? (
            <div className={styles.empty}>
              <ListChecks size={36} />
              <strong>
                {!loaded
                  ? error
                    ? trans("Chưa tải được công việc")
                    : trans("Đang tải…")
                  : schedule && tasks.length
                    ? day
                      ? trans("Không có việc phù hợp trong ngày này")
                      : trans("Không có việc phù hợp trong tháng này")
                    : tasks.length
                      ? trans("Không có việc trong mục này")
                      : trans("Chưa có công việc")}
              </strong>
              {loaded &&
                !tasks.length &&
                trans("Nhập việc đầu tiên ở trên rồi nhấn Enter.")}
            </div>
          ) : (
            <ul className={styles.list} ref={list}>
              {visible.map((t, index) => {
                const lateTask = overdue(t, now);
                return (
                  <li
                    key={t.id}
                    data-id={t.id}
                    data-late={lateTask}
                    data-drag={drag === t.id}
                    data-target={
                      target === t.id && drag !== target
                        ? visible.findIndex((v) => v.id === drag) < index
                          ? "after"
                          : "before"
                        : ""
                    }
                  >
                    {edit === t.id ? (
                      <TaskForm task={t} close={() => setEdit("")} />
                    ) : (
                      <>
                        {!calendar && (
                          <button
                            className={styles.grip}
                            disabled={saving}
                            aria-label={trans("Sắp xếp") + " " + t.title}
                            title={trans("Kéo thả hoặc dùng phím ↑ ↓")}
                            onKeyDown={(e) => {
                              if (
                                e.key === "ArrowUp" ||
                                e.key === "ArrowDown"
                              ) {
                                e.preventDefault();
                                move(
                                  t.id,
                                  visible[
                                    index + (e.key === "ArrowUp" ? -1 : 1)
                                  ]?.id,
                                );
                              }
                            }}
                            onPointerDown={(e) => {
                              if (!e.isPrimary || e.button !== 0) return;
                              e.currentTarget.setPointerCapture(e.pointerId);
                              setDrag(t.id);
                              setTarget(t.id);
                            }}
                            onPointerMove={(e) => {
                              if (
                                !e.currentTarget.hasPointerCapture(e.pointerId)
                              )
                                return;
                              const y = e.clientY;
                              if (y < 60 || y > innerHeight - 60)
                                window.scrollBy(0, y < 60 ? -18 : 18);
                              const rows = list.current?.querySelectorAll("li");
                              const row =
                                rows &&
                                Array.from(rows).find(
                                  (r) => r.getBoundingClientRect().bottom >= y,
                                );
                              setTarget(row?.dataset.id ?? visible.at(-1)?.id);
                            }}
                            onPointerUp={(e) => {
                              if (
                                e.currentTarget.hasPointerCapture(e.pointerId)
                              )
                                move(t.id, target);
                            }}
                            onLostPointerCapture={() => {
                              setDrag(undefined);
                              setTarget(undefined);
                            }}
                          >
                            <GripVertical size={18} />
                          </button>
                        )}
                        <input
                          type="checkbox"
                          checked={t.done}
                          aria-label={trans("Hoàn thành") + " " + t.title}
                          disabled={saving}
                          onChange={() => update({ ...t, done: !t.done })}
                        />
                        <div className={styles.details}>
                          <button
                            className={t.done ? styles.done : ""}
                            onClick={() => setEdit(t.id)}
                          >
                            {t.title}
                          </button>
                          {t.deadline !== null && (
                            <span>
                              <Clock3 size={13} />
                              {lateTask && trans("Quá hạn ·") + " "}
                              {new Date(t.deadline).toLocaleString(locale, {
                                hour: "2-digit",
                                minute: "2-digit",
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                              })}
                            </span>
                          )}
                        </div>
                        {lateTask && (
                          <button
                            className={styles.delay}
                            disabled={saving}
                            title={trans("Dời hạn 15 phút tính từ bây giờ")}
                            onClick={() =>
                              update({
                                ...t,
                                deadline: Date.now() + 15 * 60000,
                              })
                            }
                          >
                            <CalendarPlus size={15} />
                            {trans("+15 phút")}
                          </button>
                        )}
                        <button
                          aria-label={trans("Sửa") + " " + t.title}
                          title={trans("Sửa việc và hạn")}
                          onClick={() => setEdit(t.id)}
                        >
                          <Pencil size={16} />
                        </button>
                        {!lateTask && (
                          <button
                            disabled={saving}
                            aria-label={trans("Xóa") + " " + t.title}
                            title={trans("Xóa việc")}
                            onClick={async () => {
                              if (
                                await ask(
                                  trans("Xóa công việc “") + t.title + "”?",
                                )
                              )
                                void save(tasks.filter((v) => v.id !== t.id));
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        {!calendar && visible.length > 1 && (
          <div className={styles.tip}>
            <GripVertical size={15} />{" "}
            {trans("Kéo tay nắm để đổi thứ tự hoặc dùng phím ↑ ↓.")}
          </div>
        )}
      </section>
    </Layout>
  );
}
