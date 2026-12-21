import { CircleAlert } from "lucide-react";
import { useRouter } from "next/router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLanguage } from "@/i18n";
import s from "./ConfirmModal.module.css";

type Ask = (message: string, action?: string) => Promise<boolean>;
const Context = createContext<Ask | null>(null);

export function useConfirm() {
  return useContext(Context)!;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const { events } = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<((accepted: boolean) => void) | null>(null);
  const [prompt, setPrompt] = useState<{ message: string; action?: string }>();
  const ask = useCallback<Ask>((message, action) => {
    if (pending.current) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      pending.current = resolve;
      setPrompt({ message, action });
    });
  }, []);
  const finish = useCallback((accepted: boolean) => {
    const resolve = pending.current;
    if (!resolve) return;
    pending.current = null;
    dialog.current?.close();
    setPrompt(undefined);
    resolve(accepted);
  }, []);
  useEffect(() => {
    if (prompt) dialog.current?.showModal();
  }, [prompt]);
  useEffect(() => {
    const cancel = () => finish(false);
    events.on("routeChangeStart", cancel);
    return () => {
      events.off("routeChangeStart", cancel);
      pending.current?.(false);
      pending.current = null;
    };
  }, [events, finish]);
  return (
    <Context.Provider value={ask}>
      {children}
      {prompt && (
        <dialog
          ref={dialog}
          className={s.modal}
          role="alertdialog"
          aria-labelledby="confirm-title"
          aria-describedby="confirm-message"
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.preventDefault();
            e.stopPropagation();
            finish(false);
          }}
          onCancel={(e) => {
            e.preventDefault();
            finish(false);
          }}
        >
          <h2 id="confirm-title">
            <CircleAlert size={21} aria-hidden="true" />
            {t("Xác nhận")}
          </h2>
          <p id="confirm-message">{prompt.message}</p>
          <footer>
            <button autoFocus type="button" onClick={() => finish(false)}>
              {t("Hủy")}
            </button>
            <button
              type="button"
              className={s.accept}
              onClick={() => finish(true)}
            >
              {prompt.action ?? t("Xóa")}
            </button>
          </footer>
        </dialog>
      )}
    </Context.Provider>
  );
}
