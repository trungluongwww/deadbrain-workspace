import { DatabaseSync } from "node:sqlite";
import { legacyLedger, migrate } from "@/utils/ledger";
import { mkdirSync } from "node:fs";
import { createBlock, row, type Workspace } from "@/utils/workspace";
function seed() {
  const total = createBlock("tracker", "Tổng tài sản", "₫");
  total.entries = [
    103, 106, 105, 110, 109, 108, 113, 116, 114, 115, 111, 114, 119, 120, 118,
    121, 124, 121, 119, 122, 126, 128, 125, 123, 126, 130, 129, 132, 130, 135.6,
  ].map((v, i) => row("", Math.round(v * 1e6), i - 29));
  const note = createBlock("note", "Ghi chú nhanh");
  note.body =
    "Ý tưởng cho cuối tuần 🌿\n\n•  Đi trekking ở núi Dinh\n•  Thử quán cà phê mới\n•  Đọc tiếp “Rừng Na Uy”";
  const transfers = createBlock("transfer", "Giao dịch gần đây", "₫");
  transfers.entries = [
    row("Lương tháng này", 18500000),
    row("Gửi tiết kiệm", -5000000, -1),
    row("Mua chứng chỉ quỹ", -2000000, -2),
    row("Lãi tiền gửi", 340000, -3),
  ];
  const tasks = createBlock("list", "Việc hôm nay");
  tasks.entries = [
    row("Chạy bộ 5 km", 0, 0, true),
    row("Cập nhật tài sản", 0, 0, true),
    row("Đọc sách 30 phút"),
    row("Lên kế hoạch cuối tuần"),
  ];
  const expense = createBlock("expense", "Chi tiêu", "₫");
  expense.entries = [row("Ăn uống", 1200000), row("Di chuyển", 450000)];
  return [
    { id: "home", title: "Tổng quan", blocks: [total, note, transfers, tasks] },
    { id: "money", title: "Chi tiêu", blocks: [expense] },
    { id: "ideas", title: "Ý tưởng", blocks: [createBlock("note", "Sổ tay")] },
    {
      id: "health",
      title: "Sức khỏe",
      blocks: [createBlock("tracker", "Cân nặng", "kg")],
    },
  ];
}
let db: DatabaseSync;
export function database() {
  if (!db) {
    mkdirSync("data", { recursive: true });
    const connection = new DatabaseSync("data/pebble.sqlite");
    connection.exec(
      "CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, revision INTEGER, boards TEXT)",
    );
    if (!connection.prepare("SELECT id FROM workspace WHERE id=1").get())
      connection
        .prepare("INSERT OR IGNORE INTO workspace VALUES(1,0,?)")
        .run(JSON.stringify(seed()));
    db = connection;
  }
  return db;
}
export function read(): Workspace {
  const result = database()
    .prepare("SELECT revision,boards FROM workspace WHERE id=1")
    .get()!;
  const stored = JSON.parse(String(result.boards));
  const value = Array.isArray(stored) ? { boards: stored } : stored;
  const finance =
    value.version === 2
      ? value
      : migrate(value.ledger ? legacyLedger.parse(value.ledger) : undefined);
  return {
    ...finance,
    boards: value.boards,
    revision: Number(result.revision),
  };
}
