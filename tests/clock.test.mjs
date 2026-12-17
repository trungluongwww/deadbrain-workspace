import test from "node:test";
import assert from "node:assert/strict";
import {
  clockSchema,
  initialClock,
  dismiss,
  due,
  durationText,
  elapsed,
  nextAlarm,
  remaining,
  toggleTimer,
} from "../src/utils/clock.ts";

test("Báo thức dùng giờ địa phương, kể cả khi qua năm mới", () => {
  const now = new Date(2026, 11, 31, 17, 30, 20).getTime();
  assert.equal(
    nextAlarm("17:31", now),
    new Date(2026, 11, 31, 17, 31).getTime(),
  );
  assert.equal(nextAlarm("17:30", now), new Date(2027, 0, 1, 17, 30).getTime());
  assert.equal(nextAlarm("00:00", now), new Date(2027, 0, 1, 0, 0).getTime());
});

test("Tạm dừng và tiếp tục đếm ngược giữ phần lẻ của giây", () => {
  const timer = toggleTimer({ ...initialClock.timer, duration: 2000 }, 1000);
  assert.equal(timer.endsAt, 3000);
  const paused = toggleTimer(timer, 1267);
  assert.equal(remaining(paused, 9000), 1733);
  const resumed = toggleTimer(paused, 10000);
  assert.equal(remaining(resumed, 11732), 1);
  assert.equal(durationText(remaining(resumed, 11732)), "00:00:01");
  assert.equal(remaining(resumed, 12000), 0);
  assert.equal(
    toggleTimer({ ...initialClock.timer, duration: 0 }, 20).endsAt,
    null,
  );
});

test("Tắt chuông chỉ xóa các hẹn đã đến giờ", () => {
  const state = {
    ...initialClock,
    alarmAt: 3000,
    timer: toggleTimer({ ...initialClock.timer, duration: 1000 }, 1000),
  };
  const restored = clockSchema.parse(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(due(restored, 1999), { alarm: false, timer: false });
  assert.deepEqual(due(restored, 2000), { alarm: false, timer: true });
  const after = dismiss(restored, 2100);
  assert.equal(after.alarmAt, 3000);
  assert.equal(remaining(after.timer, 3100), 1000);
  assert.deepEqual(due(after, 3000), { alarm: true, timer: false });
  assert.deepEqual(due(restored, 4000), { alarm: true, timer: true });
  assert.deepEqual(due(dismiss(restored, 4000), 4100), {
    alarm: false,
    timer: false,
  });
});

test("Bấm giờ cộng dồn thời gian chạy và hiển thị phần trăm giây", () => {
  const watch = { startedAt: 1000, elapsed: 1234, laps: [1000] };
  assert.equal(elapsed(watch, 2500), 2734);
  assert.equal(elapsed({ ...watch, startedAt: null }, 2500), 1234);
  assert.equal(durationText(2734, true), "00:00:02.73");
  assert.equal(durationText(360000000, true), "100:00:00.00");
  assert.equal(durationText(359999000), "99:59:59");
});
