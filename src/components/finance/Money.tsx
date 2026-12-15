import { useState } from "react";
import { fmt } from "./format";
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
  const [text, setText] = useState(value == null ? "" : fmt(value));
  return (
    <input
      name={name}
      aria-label={name}
      placeholder={placeholder}
      required={!optional}
      autoComplete="off"
      inputMode="text"
      pattern="-?[0-9.]+"
      value={text}
      onChange={(e) => {
        const raw = e.target.value.replace(/[.\s₫]/g, "");
        if (!/^-?\d{0,15}$/.test(raw)) return;
        setText(raw === "" || raw === "-" ? raw : fmt(Number(raw)));
        onValue?.(raw === "" || raw === "-" ? null : Number(raw));
      }}
      onBlur={(e) => {
        if (onCommit) {
          if (!e.target.validity.valid) {
            setText(value == null ? "" : fmt(value));
            return;
          }
          onCommit(text === "" ? null : Number(text.replaceAll(".", "")));
        }
      }}
      onKeyDown={(e) => {
        if (onCommit && e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}
