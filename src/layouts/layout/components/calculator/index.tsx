import { Calculator, Check, Copy, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { evaluateExpression } from "./math";
import styles from "./index.module.css";

function CopyResult({ value }: { value: string }) {
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(""), 1800);
    return () => clearTimeout(timer);
  }, [feedback]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback("Đã sao chép");
    } catch {
      setFeedback("Sao chép thất bại");
    }
  }

  return (
    <button
      className={styles.copy}
      title="Sao chép kết quả"
      aria-label="Sao chép kết quả"
      onClick={copy}
    >
      {feedback === "Đã sao chép" ? <Check size={17} /> : <Copy size={17} />}
      <small role="status">{feedback}</small>
    </button>
  );
}

export default function CalculatorPopup() {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [expression, setExpression] = useState("");
  const result = evaluateExpression(expression);

  return (
    <>
      <button
        className={styles.trigger}
        title="Máy tính"
        aria-label="Máy tính"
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
        aria-label="Máy tính"
        className={styles.popup}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className={styles.body}>
          <div className={styles.title}>
            Máy tính
            <button aria-label="Đóng máy tính" onClick={() => dialog.current?.close()}>
              <X size={18} />
            </button>
          </div>
          <input
            ref={input}
            aria-label="Biểu thức"
            placeholder="1+2+3 -1 -3"
            autoComplete="off"
            spellCheck={false}
            value={expression}
            onChange={(event) => setExpression(event.target.value)}
          />
          <div className={styles.result}>
            <output aria-live="polite">{result}</output>
            {result.startsWith("= ") && (
              <CopyResult key={result} value={result.slice(2).replaceAll(".", "")} />
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
