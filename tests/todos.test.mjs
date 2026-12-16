import test from "node:test";
import assert from "node:assert/strict";
import { monthTasks } from "../src/utils/todos.ts";
import { lunarDay } from "../src/utils/lunar.ts";

test("Lịch nhóm theo giờ máy và giữ nguyên thứ tự danh sách gốc", () => {
  const last = { deadline: new Date(2024, 1, 29, 23, 59).getTime() };
  const first = { deadline: new Date(2024, 1, 29).getTime() };
  const next = { deadline: new Date(2024, 2, 1).getTime() };
  const undated = { deadline: null };
  const tasks = [last, next, first, undated];
  const month = monthTasks(tasks, new Date(2024, 1, 1));
  assert.equal(month.days.length, 29);
  assert.deepEqual(month.days[28], [first, last]);
  assert.deepEqual(month.undated, [undated]);
  assert.deepEqual(monthTasks(tasks, new Date(2024, 2, 1)).days[0], [next]);
  assert.deepEqual(tasks, [last, next, first, undated]);
});

test("Âm lịch Việt Nam, tháng nhuận và ngày hoàng đạo, hắc đạo", () => {
  assert.equal(lunarDay(2007, 2, 17).short, "1/1");
  assert.equal(lunarDay(2025, 7, 25).short, "1/6N");
  assert.equal(lunarDay(2026, 2, 17).short, "1/1");
  assert.equal(lunarDay(2026, 2, 17).lucky, true);
  assert.equal(lunarDay(2026, 2, 18).lucky, false);
  assert.equal(lunarDay(2200, 1, 1), null);
});
