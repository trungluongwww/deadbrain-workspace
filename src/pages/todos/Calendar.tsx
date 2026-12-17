import { useLanguage } from "@/i18n";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { overdue, type Todo } from "@/utils/todos";
import { lunarDay } from "@/utils/lunar";
import styles from "./index.module.css";

export default function Calendar({
  month,
  days,
  selected,
  onMonth,
  onDay,
  now,
}: {
  month: Date;
  days: Todo[][];
  selected?: number;
  onMonth: (month: Date) => void;
  onDay: (day?: number) => void;
  now: number;
}) {
  const { t, locale, language } = useLanguage();
  const year = month.getFullYear();
  const index = month.getMonth();
  const offset = (new Date(year, index, 1).getDay() + 6) % 7;
  const today = new Date(now);
  return (
    <>
      <div className={styles.calendar}>
        <div className={styles.month}>
          <button
            aria-label={t("Tháng trước")}
            onClick={() => onMonth(new Date(year, index - 1, 1))}
          >
            <ChevronLeft size={18} />
          </button>
          <strong aria-live="polite">
            {language === "vi"
              ? "Tháng " + (index + 1) + "/" + year
              : month.toLocaleDateString(locale, {
                  month: "long",
                  year: "numeric",
                })}
          </strong>
          <button
            aria-label={t("Tháng sau")}
            onClick={() => onMonth(new Date(year, index + 1, 1))}
          >
            <ChevronRight size={18} />
          </button>
          <button onClick={() => onMonth(new Date())}>{t("Hôm nay")}</button>
        </div>
        <div className={styles.legend}>
          {t("Âm lịch")}
          <span data-lucky="true">{t("Hoàng đạo")}</span>
          <span data-lucky="false">{t("Hắc đạo")}</span>
          <span>{t("N = nhuận")}</span>
        </div>
        <div className={styles.grid}>
          {(language === "vi"
            ? ["T2", "T3", "T4", "T5", "T6", "T7", "CN"]
            : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
          ).map((label) => (
            <strong key={label}>{label}</strong>
          ))}
          {days.map((items, i) => {
            const day = i + 1;
            const lunar = lunarDay(year, index + 1, day);
            const lunarLabel = lunar
              ? [
                  t("Âm lịch"),
                  lunar.date,
                  lunar.leap ? t("nhuận") : "",
                  "·",
                  lunar.lucky ? t("Hoàng đạo") : t("Hắc đạo"),
                ]
                  .filter(Boolean)
                  .join(" ")
              : undefined;
            const isToday =
              today.getFullYear() === year &&
              today.getMonth() === index &&
              today.getDate() === day;
            return (
              <button
                key={day}
                style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
                aria-current={isToday ? "date" : undefined}
                aria-pressed={selected === day}
                title={lunarLabel}
                aria-label={`${day}/${index + 1}/${year}, ${lunarLabel ?? ""}, ${items.length} ${t("việc", items.length)}`}
                onClick={() => onDay(selected === day ? undefined : day)}
              >
                <span className={styles.dates}>
                  <b>{day}</b>
                  {lunar && (
                    <span data-lucky={lunar.lucky}>
                      {lunar.date + (lunar.leap ? t("N") : "")}
                    </span>
                  )}
                </span>
                {items.slice(0, 2).map((task) => (
                  <span
                    key={task.id}
                    className={styles.event}
                    data-late={overdue(task, now)}
                    data-done={task.done}
                    title={task.title}
                  >
                    {new Date(task.deadline!).toLocaleTimeString(locale, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    {task.title}
                  </span>
                ))}
                {items.length > 2 && (
                  <small>
                    +{items.length - 2} {t("việc", items.length - 2)}
                  </small>
                )}
                {!!items.length && (
                  <span
                    className={styles.count}
                    data-late={items.some((t) => overdue(t, now))}
                  >
                    {items.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className={styles.agenda}>
        <strong>
          {selected
            ? `${t("Ngày")} ${selected}/${index + 1}/${year}`
            : t("Việc trong tháng và việc chưa đặt hạn")}
        </strong>
        {selected && (
          <button onClick={() => onDay()}>{t("Xem cả tháng")}</button>
        )}
      </div>
    </>
  );
}
