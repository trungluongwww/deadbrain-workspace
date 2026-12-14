import { z } from "zod";
import { ledgerSchema } from "./ledger";
export const kinds = [
  "tracker",
  "note",
  "transfer",
  "list",
  "expense",
  "number",
] as const;
export type Kind = (typeof kinds)[number];
export const labels: Record<Kind, string> = {
  tracker: "Theo dõi theo ngày",
  note: "Ghi chú",
  transfer: "Giao dịch",
  list: "Danh sách việc",
  expense: "Chi tiêu theo tháng",
  number: "Chỉ số",
};
const title = z.string().trim().min(1);
const entry = z.object({
  id: title,
  date: z.iso.date(),
  label: z.string(),
  value: z.number(),
  done: z.boolean(),
});
const block = z.object({
  id: title,
  title,
  kind: z.enum(kinds),
  unit: z.string(),
  body: z.string(),
  entries: z.array(entry),
});
export const schema = z.object({
  ledger: ledgerSchema,
  revision: z.int().nonnegative(),
  boards: z
    .array(z.object({ id: title, title, blocks: z.array(block) }))
    .min(1),
});
export type Workspace = z.infer<typeof schema>;
export type Block = z.infer<typeof block>;
export type Entry = z.infer<typeof entry>;
export function day(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
}
export function createBlock(kind: Kind, title: string, unit = ""): Block {
  return { id: crypto.randomUUID(), kind, title, unit, body: "", entries: [] };
}
export function row(label = "", value = 0, offset = 0, done = false): Entry {
  return { id: crypto.randomUUID(), label, value, date: day(offset), done };
}
