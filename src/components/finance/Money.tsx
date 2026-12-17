import { useState } from "react";
import { useMoneyFormat } from "./format";
export default function Money({
  value,
  name,
  optional = false,
  placeholder = "0",
  onCommit,
  onValue,
}: {
  value?: number | null;
  name: string;
  optional?: boolean;
  placeholder?: string;
  onCommit?: (n: number | null) => void;
  onValue?: (n: number | null) => void;
}) {
  const { fmt, groupSeparator } = useMoneyFormat();
  const [raw, setRaw] = useState(value == null ? "" : String(value));
  const text = raw === "" || raw === "-" ? raw : fmt(Number(raw));
  return (
    <>
      <input type="hidden" name={name} value={raw} />
      <input
        placeholder={placeholder}
        required={!optional}
        autoComplete="off"
        inputMode="text"
        pattern="-?[0-9.,]+"
        value={text}
        onChange={(e) => {
          const raw = e.target.value
            .replaceAll(groupSeparator, "")
            .replace(/[\s₫]/g, "");
          if (!/^-?\d{0,15}$/.test(raw)) return;
          setRaw(raw);
          onValue?.(raw === "" || raw === "-" ? null : Number(raw));
        }}
        onBlur={(e) => {
          if (onCommit) {
            if (!e.target.validity.valid) {
              setRaw(value == null ? "" : String(value));
              return;
            }
            onCommit(text === "" ? null : Number(raw));
          }
        }}
        onKeyDown={(e) => {
          if (onCommit && e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </>
  );
}
