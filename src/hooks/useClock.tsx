import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { useRouter } from "next/router";
import { BellRing } from "lucide-react";
import { clock } from "@/config/navigation";
import { clockSchema, initialClock, due, dismiss } from "@/utils/clock";
import { useLanguage } from "@/i18n";
import { useAlarm } from "./useAlarm";
import styles from "@/pages/clock/index.module.css";

const storageKey = "deadbrain.clock";
function useClockState() {
  const [state, setState] = useState(initialClock);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(0);
  const { pathname } = useRouter();
  useEffect(() => {
    try {
      const saved = clockSchema.safeParse(
        JSON.parse(sessionStorage.getItem(storageKey) ?? "null"),
      );
      if (saved.success) setState(saved.data);
    } catch {
      // Timers also work in memory if the browser blocks storage.
    }
    setNow(Date.now());
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Keep running in memory.
    }
  }, [state, loaded]);

  const {
    alarmAt,
    timer: { endsAt },
  } = state;
  const ringing = due(state, now);
  const scheduled = alarmAt !== null || endsAt !== null;
  const sound = useAlarm(
    ringing.alarm || ringing.timer,
    pathname === clock.href || scheduled,
  );
  useEffect(() => {
    if (!scheduled) return;
    function check() {
      setNow(Date.now());
    }
    const next = Math.min(
      ...[alarmAt, endsAt].filter(
        (at): at is number => at !== null && at > now,
      ),
    );
    const timeout = Number.isFinite(next)
      ? window.setTimeout(check, Math.max(0, next - Date.now()))
      : undefined;
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [alarmAt, endsAt, now, scheduled]);
  return { state, setState, loaded, sound, ringing };
}
const Context = createContext<ReturnType<typeof useClockState> | null>(null);
export function useClock() {
  return useContext(Context)!;
}

function Ringing() {
  const { t } = useLanguage();
  const { setState, ringing } = useClock();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function stop() {
    const now = Date.now();
    setState((prev) => dismiss(prev, now));
  }
  return (
    <dialog
      className={styles.ringing}
      ref={ref}
      onCancel={stop}
      aria-labelledby="clock-alert"
    >
      <BellRing size={36} />
      <h2 id="clock-alert">
        {[
          ringing.alarm && t("Đến giờ báo thức"),
          ringing.timer && t("Đã hết giờ"),
        ]
          .filter(Boolean)
          .join(" · ")}
      </h2>
      <button className="primary" onClick={stop}>
        {t("Tắt chuông")}
      </button>
    </dialog>
  );
}

export function ClockProvider({ children }: { children: ReactNode }) {
  const value = useClockState();
  return (
    <Context.Provider value={value}>
      {children}
      {(value.ringing.timer || value.ringing.alarm) && <Ringing />}
    </Context.Provider>
  );
}
