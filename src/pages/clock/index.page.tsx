import { useState, useEffect } from "react";
import {
  AlarmClock,
  Bell,
  Clock3,
  Flag,
  Hourglass,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
} from "lucide-react";
import Layout from "@/layouts/layout";
import { useClock } from "@/hooks/useClock";
import { useLanguage } from "@/i18n";
import {
  durationText,
  elapsed,
  initialClock,
  nextAlarm,
  pad,
  remaining,
  toggleTimer,
} from "@/utils/clock";
import styles from "./index.module.css";

function useNow(interval: number) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    function tick() {
      setNow(Date.now());
    }
    tick();
    if (!interval) return;
    const id = window.setInterval(tick, interval);
    return () => window.clearInterval(id);
  }, [interval]);
  return now;
}

function LocalTime({ now }: { now: number }) {
  const { locale, t } = useLanguage();
  const date = new Date(now);
  const seconds = now ? date.getSeconds() : 0;
  const minutes = now ? date.getMinutes() + seconds / 60 : 0;
  const hours = now ? date.getHours() + minutes / 60 : 0;
  return (
    <div className={styles.local}>
      <svg viewBox="0 0 120 120" aria-hidden="true" className={styles.face}>
        <circle cx="60" cy="60" r="58" fill="var(--surface)" stroke="var(--line)" />
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            transform={"rotate(" + i * 6 + " 60 60)"}
            d={i % 5 ? "M60 8v3" : "M60 8v7"}
            stroke={i % 5 ? "var(--outline)" : "var(--accent)"}
            strokeWidth={i % 5 ? 1 : 2}
          />
        ))}
        <g strokeLinecap="round">
          <path
            d="M60 60V33"
            stroke="var(--text)"
            strokeWidth="5"
            transform={"rotate(" + hours * 30 + " 60 60)"}
          />
          <path
            d="M60 60V20"
            stroke="var(--accent)"
            strokeWidth="3"
            transform={"rotate(" + minutes * 6 + " 60 60)"}
          />
          <path
            d="M60 69V16"
            stroke="#d68738"
            strokeWidth="1.6"
            transform={"rotate(" + seconds * 6 + " 60 60)"}
          />
        </g>
        <circle cx="60" cy="60" r="3" fill="#d68738" />
      </svg>
      <div>
        <div className={styles.caption}>
          <Clock3 size={15} />
          {t("Giờ địa phương")}
        </div>
        <div className={styles.time}>
          {now
            ? date.toLocaleTimeString(locale, {
                hour12: false,
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })
            : "--:--:--"}
        </div>
        <div className={styles.date}>
          {now
            ? date.toLocaleDateString(locale, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })
            : " "}
        </div>
      </div>
    </div>
  );
}

function Alarm({ now }: { now: number }) {
  const {
    state: { alarmAt },
    setState,
    sound,
  } = useClock();
  const { t, locale } = useLanguage();
  const [time, setTime] = useState("07:00");
  const alarm = alarmAt === null ? null : new Date(alarmAt);
  return (
    <form
      className={styles.alarm}
      onSubmit={(e) => {
        e.preventDefault();
        const at = alarm ? null : nextAlarm(time, Date.now());
        if (at) sound.enable();
        setState((prev) => ({ ...prev, alarmAt: at }));
      }}
    >
      <h2>
        <AlarmClock size={19} />
        {t("Báo thức")}
      </h2>
      <div className={styles.row}>
        <input
          aria-label={t("Giờ báo thức")}
          type="time"
          required
          disabled={!!alarm}
          value={
            alarm ? pad(alarm.getHours()) + ":" + pad(alarm.getMinutes()) : time
          }
          onChange={(e) => setTime(e.target.value)}
        />
        <button className={alarm ? styles.secondary : "primary"}>
          <Bell size={16} />
          {alarm ? t("Hủy hẹn") : t("Đặt báo thức")}
        </button>
      </div>
      <div className={styles.hint}>
        {alarm ? (
          <>
            {alarm.toLocaleDateString(locale, {
              day: "numeric",
              month: "short",
            })}{" "}
            · {t("Còn")} {durationText(Math.max(0, alarm.getTime() - now))}
          </>
        ) : (
          t("Chuông sẽ reo vào lần tới khi đến giờ đã chọn.")
        )}
      </div>
    </form>
  );
}

function StopwatchDisplay() {
  const {
    state: { watch },
  } = useClock();
  const now = useNow(watch.startedAt === null ? 0 : 30);
  const value = durationText(elapsed(watch, now), true);
  return (
    <div className={styles.display} role="timer">
      {value.slice(0, -3)}
      <small>{value.slice(-3)}</small>
    </div>
  );
}
function Stopwatch() {
  const { t } = useLanguage();
  const {
    state: { watch },
    setState,
  } = useClock();
  const running = watch.startedAt !== null;

  function toggle() {
    const at = Date.now();
    const next = running
      ? { ...watch, elapsed: elapsed(watch, at), startedAt: null }
      : { ...watch, startedAt: at };
    setState((prev) => ({ ...prev, watch: next }));
  }
  function lap() {
    const laps = [...watch.laps, elapsed(watch, Date.now())];
    setState((prev) => ({ ...prev, watch: { ...watch, laps } }));
  }
  return (
    <article className={styles.panel}>
      <h2>
        <span className="tile">
          <Timer size={19} />
        </span>
        {t("Bấm giờ")}
      </h2>
      <StopwatchDisplay />
      <div className={styles.actions}>
        <button className="primary" onClick={toggle}>
          {running ? <Pause size={16} /> : <Play size={16} />}
          {running
            ? t("Tạm dừng")
            : watch.elapsed
              ? t("Tiếp tục")
              : t("Bắt đầu")}
        </button>
        {running ? (
          <button className={styles.secondary} onClick={lap}>
            <Flag size={16} />
            {t("Ghi vòng")}
          </button>
        ) : (
          <button
            className={styles.secondary}
            disabled={!watch.elapsed && !watch.laps.length}
            onClick={() =>
              setState((prev) => ({ ...prev, watch: initialClock.watch }))
            }
          >
            <RotateCcw size={16} />
            {t("Đặt lại")}
          </button>
        )}
      </div>
      {watch.laps.length ? (
        <div className={styles.laps}>
          <table>
            <thead>
              <tr>
                <th>{t("Vòng")}</th>
                <th>{t("Thời gian vòng")}</th>
                <th>{t("Tổng")}</th>
              </tr>
            </thead>
            <tbody>
              {watch.laps
                .map((ms, index) => (
                  <tr key={index}>
                    <td>{pad(index + 1)}</td>
                    <td>
                      {durationText(ms - (watch.laps[index - 1] ?? 0), true)}
                    </td>
                    <td>{durationText(ms, true)}</td>
                  </tr>
                ))
                .reverse()}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={styles.hint}>
          {t("Chọn Ghi vòng khi đang chạy để lưu từng mốc.")}
        </p>
      )}
    </article>
  );
}

function Countdown({ now }: { now: number }) {
  const { t } = useLanguage();
  const {
    state: { timer },
    setState,
    sound,
  } = useClock();
  const running = timer.endsAt !== null;
  const paused = timer.remaining !== null;
  const left = Math.min(timer.duration, remaining(timer, now));
  const editing = !running && !paused;
  function reset(duration: number) {
    setState((prev) => ({
      ...prev,
      timer: { duration, endsAt: null, remaining: null },
    }));
  }
  function toggle() {
    if (!running) sound.enable();
    const at = Date.now();
    setState((prev) => ({ ...prev, timer: toggleTimer(prev.timer, at) }));
  }
  const [draft, setDraft] = useState<{ index: number; text: string }>();
  const units = [t("Giờ"), t("Phút"), t("Giây")];
  const parts = durationText(timer.duration).split(":");
  return (
    <article className={styles.panel}>
      <h2>
        <span className={"tile " + styles.sand}>
          <Hourglass size={18} />
        </span>
        {t("Đếm ngược")}
      </h2>
      {editing ? (
        <div className={styles.fields}>
          {parts.map((part, i) => (
            <label key={i}>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={draft?.index === i ? draft.text : part}
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => e.currentTarget.select()}
                onBlur={() => setDraft(undefined)}
                onChange={(e) => {
                  const text = e.currentTarget.value;
                  if (!/^\d{0,2}$/.test(text) || Number(text) > (i ? 59 : 99))
                    return;
                  const updated = parts.map((v, j) =>
                    Number(i === j ? text : v),
                  );
                  reset(
                    (updated[0] * 3600 + updated[1] * 60 + updated[2]) * 1000,
                  );
                  setDraft({ index: i, text });
                }}
              />
              {units[i]}
            </label>
          ))}
        </div>
      ) : (
        <div className={styles.display} role="timer">
          {durationText(left)}
        </div>
      )}
      <div className={styles.actions}>
        <button className="primary" disabled={!timer.duration} onClick={toggle}>
          {running ? <Pause size={16} /> : <Play size={16} />}
          {running ? t("Tạm dừng") : paused ? t("Tiếp tục") : t("Bắt đầu")}
        </button>
        <button
          className={styles.secondary}
          disabled={editing && timer.duration === initialClock.timer.duration}
          onClick={() =>
            reset(editing ? initialClock.timer.duration : timer.duration)
          }
        >
          <RotateCcw size={16} />
          {t("Đặt lại")}
        </button>
      </div>
      {editing ? (
        <div className={styles.presets}>
          {[1, 5, 10, 15, 25].map((min) => (
            <button
              key={min}
              aria-pressed={timer.duration === min * 60000}
              onClick={() => reset(min * 60000)}
            >
              {min} {t("phút")}
            </button>
          ))}
        </div>
      ) : (
        <progress
          aria-label={t("Đếm ngược")}
          max={timer.duration}
          value={left}
        />
      )}
    </article>
  );
}

export default function ClockPage() {
  const { t } = useLanguage();
  const { sound, loaded, ringing, state } = useClock();
  const armed = state.alarmAt !== null || state.timer.endsAt !== null;
  const now = useNow(250);
  return (
    <Layout title={t("Đồng hồ")}>
      <section className={styles.page}>
        <div className="heading">
          <h1>{t("Đồng hồ")}</h1>
          <button
            className={styles.secondary}
            onClick={sound.test}
            disabled={ringing.alarm || ringing.timer}
          >
            <Volume2 size={17} />
            {armed && !sound.ready ? t("Bật và thử chuông") : t("Thử chuông")}
          </button>
        </div>
        {sound.failed && (
          <p role="alert">
            {t(
              "Không bật được chuông. Hãy kiểm tra quyền âm thanh của trình duyệt.",
            )}
          </p>
        )}
        <article className={styles.hero}>
          <LocalTime now={now} />
          {loaded && now > 0 && <Alarm now={now} />}
        </article>
        {loaded && now > 0 && (
          <div className={styles.grid}>
            <Stopwatch />
            <Countdown now={now} />
          </div>
        )}
        <p className={styles.notice}>
          <Bell size={15} />
          {t(
            "Giữ thẻ này mở và thiết bị hoạt động. Chuông lặp mỗi 5 giây cho đến khi bạn tắt.",
          )}
        </p>
      </section>
    </Layout>
  );
}
