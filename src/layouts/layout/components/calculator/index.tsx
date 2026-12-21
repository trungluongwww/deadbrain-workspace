import { useLanguage } from "@/i18n";
import { Calculator, Check, Copy, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { evaluateExpression } from "./math";
import styles from "./index.module.css";

function copyWithEvent(value: string) {
  let written = false;
  function onCopy(event: ClipboardEvent) {
    if (!event.clipboardData) return;
    event.clipboardData.setData("text/plain", value);
    event.preventDefault();
    written = true;
  }
  document.addEventListener("copy", onCopy, { once: true });
  try {
    return document.execCommand("copy") && written;
  } catch {
    return false;
  } finally {
    document.removeEventListener("copy", onCopy);
  }
}

function CopyResult({ value }: { value: string }) {
  const { t, translate } = useLanguage();
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 1800);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function copy() {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        setFeedback("Đã sao chép");
        return;
      } catch {
        // Some browsers expose the API but reject writes.
      }
    }
    setFeedback(copyWithEvent(value) ? "Đã sao chép" : "Sao chép thất bại");
  }

  return (
    <button
      className={styles.copy}
      title={t("Sao chép kết quả")}
      aria-label={t("Sao chép kết quả")}
      onClick={copy}
    >
      {feedback === "Đã sao chép" ? <Check size={17} /> : <Copy size={17} />}
      <small role="status">{translate(feedback)}</small>
    </button>
  );
}

export default function CalculatorPopup() {
  const { t, translate, locale, groupSeparator } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [expression, setExpression] = useState("");
  const result = translate(evaluateExpression(expression, locale));

  return (
    <>
      <button
        className={styles.trigger}
        title={t("Máy tính")}
        aria-label={t("Máy tính")}
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          input.current?.focus();
        }}
      >
        <Calculator size={19} />
      </button>
      <dialog
        ref={dialog}
        aria-label={t("Máy tính")}
        className={styles.popup}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className={styles.body}>
          <div className={styles.title}>
            {t("Máy tính")}
            <button
              aria-label={t("Đóng máy tính")}
              onClick={() => dialog.current?.close()}
            >
              <X size={18} />
            </button>
          </div>
          <input
            ref={input}
            aria-label={t("Biểu thức")}
            placeholder="1+2+3 -1 -3"
            autoComplete="off"
            spellCheck={false}
            value={expression}
            onChange={(event) => setExpression(event.target.value)}
          />
          <div className={styles.result}>
            <output aria-live="polite">{result}</output>
            {result.startsWith("= ") && (
              <CopyResult
                key={result}
                value={result.slice(2).replaceAll(groupSeparator, "")}
              />
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
