import { legacyLedger } from "./ledger";
import { randomId } from "./randomId";
import type { CellValue } from "exceljs";
function raw(value: CellValue): unknown {
  if (value && typeof value === "object") {
    if ("formula" in value || "sharedFormula" in value)
      return value.result ?? Number(value.formula);
    if ("richText" in value) return value.richText.map((t) => t.text).join("");
  }
  return value;
}
function date(value: unknown) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "number")
    return new Date((value - 25569) * 86400000).toISOString().slice(0, 10);
  return String(value).trim();
}
function numeric(value: unknown) {
  if (value == null || value === "") throw Error("Thiếu số tiền");
  const n = Number(value);
  if (!Number.isFinite(n)) throw Error("Số tiền không hợp lệ");
  return n;
}
export async function importLedger(bytes: ArrayBuffer) {
  const Excel = await import("exceljs");
  const book = new Excel.Workbook();
  await book.xlsx.load(bytes);
  function sheet(name: string) {
    const found = book.worksheets.find(
      (s) => s.name.trim().toLowerCase() === name,
    );
    if (!found) throw Error("Thiếu tab " + name);
    return found;
  }
  const transactions: unknown[] = [],
    snapshots: unknown[] = [];
  const years: Record<string, (number | null)[]> = {};
  sheet("transactions").eachRow((row, i) => {
    if (i === 1 || !row.getCell(1).value) return;
    const cell = (n: number) => raw(row.getCell(n).value);
    transactions.push({
      id: randomId(),
      date: date(cell(1)),
      wallet: String(cell(2) ?? "").trim(),
      category: String(cell(3) ?? ""),
      amount: numeric(cell(4)),
      type: String(cell(5)).trim(),
      note: String(cell(6) ?? ""),
    });
  });
  sheet("snapshot").eachRow((row, i) => {
    if (i === 1 || !row.getCell(1).value) return;
    const cell = (n: number) => raw(row.getCell(n).value);
    snapshots.push({
      id: randomId(),
      date: date(cell(1)),
      market: numeric(cell(3)),
      change: cell(6) == null ? null : numeric(cell(6)),
      note: String(cell(7) ?? ""),
    });
  });
  const expenses = sheet("chi tiêu");
  expenses.eachRow((row, i) => {
    if (i === 1 || !row.getCell(1).value) return;
    const year = String(raw(row.getCell(1).value));
    years[year] = Array.from({ length: 12 }, (_, index) => {
      const value = raw(row.getCell(index + 2).value);
      return value == null ? null : numeric(value);
    });
  });
  const result = legacyLedger.safeParse({
    transactions,
    snapshots,
    years,
    notes: String(raw(expenses.getCell("N1").value) ?? ""),
  });
  if (!result.success)
    throw Error(
      "Dữ liệu không hợp lệ ở " + result.error.issues[0].path.join(" / "),
    );
  return result.data;
}
