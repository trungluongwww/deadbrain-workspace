import test from "node:test";
import assert from "node:assert/strict";
import { english, messages } from "../src/i18n/messages.ts";
import { migrate } from "../src/utils/ledger.ts";
import { evaluateExpression } from "../src/layouts/layout/components/calculator/math.ts";

const vi = messages("vi");
const en = messages("en");

test("Vietnamese source labels and English translations", () => {
  for (const [key, value] of Object.entries(english)) {
    assert.equal(vi.t(key), key);
    assert.ok(value.trim(), key);
    assert.equal(en.translate(key), value);
  }
  assert.equal(en.t("Lịch sử chốt số dư"), "Snapshot history");
  assert.equal(en.t("việc quá hạn", 1), "overdue task");
  assert.equal(en.t("việc quá hạn", 0), "overdue tasks");
  assert.equal(vi.t("việc quá hạn", 2), "việc quá hạn");
});

test("Only original built-in reasons use translated names", () => {
  const { reasons } = migrate().settings;
  for (const reason of reasons) {
    assert.equal(vi.optionLabel(reason), reason.label);
    assert.notEqual(en.optionLabel(reason), reason.label);
  }
  assert.equal(en.optionLabel({ ...reasons[0], label: "Ghi chú" }), "Ghi chú");
  assert.equal(en.optionLabel({ id: "custom", label: "Khác" }), "Khác");
});

test("Error translations preserve details", () => {
  assert.equal(
    en.translate("Chưa lưu được dữ liệu (409)"),
    "Could not save data (409)",
  );
  assert.equal(en.translate("Thiếu tab chi tiêu"), "Missing sheet chi tiêu");
  assert.equal(en.translate("HTTP 500"), "HTTP 500");
});

test("Calculator uses the selected grouping and decimal separators", () => {
  assert.equal(evaluateExpression("2469/2", vi.locale), "= 1.234,5");
  assert.equal(evaluateExpression("2469/2", en.locale), "= 1,234.5");
  assert.equal(
    en.translate(evaluateExpression("1/0", en.locale)),
    "Cannot divide by zero",
  );
});
