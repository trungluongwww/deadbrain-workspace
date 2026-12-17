import { useLanguage } from "@/i18n";
import Link from "next/link";
import { useRouter } from "next/router";
import { BellRing } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import { todos } from "@/config/navigation";
import { loadTodos, saveTodos } from "@/repositories/todoRepository";
import { overdue, type Todo, type TodoList } from "@/utils/todos";
import { useAlarm } from "./useAlarm";

function useList() {
  const [data, setData] = useState<TodoList>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(Date.now);
  const channel = useRef<BroadcastChannel | null>(null);
  const pending = useRef(false);
  const refresh = useCallback(async () => {
    try {
      const next = await loadTodos();
      setData((prev) => (prev && prev.revision >= next.revision ? prev : next));
      setError("");
    } catch {
      setError("Không tải được danh sách. Kiểm tra kết nối rồi thử lại.");
    }
    setNow(Date.now());
  }, []);
  useEffect(() => {
    void refresh();
    if (typeof BroadcastChannel !== "undefined") {
      channel.current = new BroadcastChannel("todos");
      channel.current.onmessage = refresh;
    }
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      channel.current?.close();
    };
  }, [refresh]);
  const tasks = data?.tasks ?? [];
  const next = tasks.reduce(
    (min, t) =>
      !t.done && t.deadline !== null && t.deadline > now
        ? Math.min(min, t.deadline)
        : min,
    Infinity,
  );
  useEffect(() => {
    if (!isFinite(next)) return;
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.min(2147483647, Math.max(0, next - Date.now())),
    );
    return () => clearTimeout(timer);
  }, [next, now]);

  async function save(tasks: Todo[]) {
    if (!data || pending.current) return false;
    pending.current = true;
    setSaving(true);
    try {
      await saveTodos({ revision: data.revision, tasks });
      const revision = data.revision + 1;
      setData((prev) =>
        prev && prev.revision > revision ? prev : { revision, tasks },
      );
      setNow(Date.now());
      setError("");
      channel.current?.postMessage(revision);
      return true;
    } catch (e) {
      await refresh();
      setError(e instanceof Error ? e.message : "Không lưu được danh sách.");
      return false;
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  const late = tasks.filter((t) => overdue(t, now)).length;
  const alarm = useAlarm(late > 0);
  return {
    tasks,
    now,
    late,
    alarm,
    save,
    saving,
    error,
    refresh,
    loaded: !!data,
  };
}

const Context = createContext<ReturnType<typeof useList> | null>(null);
export function useTodos() {
  return useContext(Context)!;
}
export function TodoProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const list = useList();
  const { pathname } = useRouter();
  return (
    <Context.Provider value={list}>
      {children}
      {list.late > 0 && pathname !== todos.href && (
        <Link className="todo-alert" role="alert" href={todos.href}>
          <BellRing size={18} /> {list.late} {t("việc quá hạn", list.late)} ·{" "}
          {list.alarm.ready ? t("Mở Todo List") : t("Mở và bật chuông")}
        </Link>
      )}
    </Context.Provider>
  );
}
