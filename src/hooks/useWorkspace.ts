import {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  useCallback,
} from "react";
import type { Workspace } from "@/utils/workspace";
import { save } from "@/repositories/workspaceRepository";
export function useWorkspaceState(initial: Workspace) {
  const [data, setData] = useState(initial);
  const [status, setStatus] = useState("");
  const [retry, setRetry] = useState(0);
  const revision = useRef(initial.revision);
  const pending = useRef(false);
  const current = useRef(initial);
  const saved = useRef(initial);
  const flush = useCallback(async () => {
    if (pending.current) return;
    pending.current = true;
    try {
      while (current.current !== saved.current) {
        const snapshot = current.current;
        await save({ ...snapshot, revision: revision.current });
        revision.current++;
        saved.current = snapshot;
      }
      setStatus("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Lỗi lưu");
    } finally {
      pending.current = false;
    }
  }, []);
  useEffect(() => {
    current.current = data;
    if (saved.current === data && !pending.current) return;
    setStatus("Đang lưu…");
    const timer = setTimeout(flush, 250);
    return () => clearTimeout(timer);
  }, [data, retry, flush]);
  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (current.current !== saved.current || pending.current) {
        event.preventDefault();
        event.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (current.current !== saved.current) void flush();
    };
  }, [flush]);
  return {
    data,
    update: (
      patch: Partial<Pick<Workspace, "ledger" | "expenses" | "settings">>,
    ) => setData((prev) => ({ ...prev, ...patch })),
    status,
    retry: () => setRetry((n) => n + 1),
  };
}
export const WorkspaceContext = createContext<ReturnType<
  typeof useWorkspaceState
> | null>(null);
export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw Error("Missing workspace");
  return workspace;
}
