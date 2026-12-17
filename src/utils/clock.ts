import { z } from "zod";

const milliseconds = z.int().nonnegative();
export const clockSchema = z.object({
  alarmAt: milliseconds.nullable(),
  timer: z.object({
    duration: milliseconds.max(359999000),
    remaining: milliseconds.nullable(),
    endsAt: milliseconds.nullable(),
  }),
  watch: z.object({
    startedAt: milliseconds.nullable(),
    elapsed: milliseconds,
    laps: z.array(milliseconds),
  }),
});
export type ClockState = z.infer<typeof clockSchema>;
type Watch = ClockState["watch"];
type Timer = ClockState["timer"];
export const initialClock: ClockState = {
  alarmAt: null,
  timer: { duration: 300000, remaining: null, endsAt: null },
  watch: { startedAt: null, elapsed: 0, laps: [] },
};

export function nextAlarm(time: string, now: number) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date(now);
  date.setHours(hours, minutes, 0, 0);
  if (date.getTime() <= now) date.setDate(date.getDate() + 1);
  return date.getTime();
}

export function elapsed(watch: Watch, now: number) {
  return (
    watch.elapsed +
    (watch.startedAt === null ? 0 : Math.max(0, now - watch.startedAt))
  );
}

export function remaining(timer: Timer, now: number) {
  return timer.endsAt === null
    ? (timer.remaining ?? timer.duration)
    : Math.max(0, timer.endsAt - now);
}

export function toggleTimer(timer: Timer, now: number): Timer {
  const left = remaining(timer, now);
  if (!left) return timer;
  return timer.endsAt === null
    ? { ...timer, endsAt: now + left, remaining: null }
    : { ...timer, endsAt: null, remaining: left };
}

export function due(state: ClockState, now: number) {
  const alarm = state.alarmAt !== null && now >= state.alarmAt;
  const timer = state.timer.endsAt !== null && now >= state.timer.endsAt;
  return { alarm, timer };
}
export function dismiss(state: ClockState, now: number): ClockState {
  const ringing = due(state, now);
  return {
    ...state,
    alarmAt: ringing.alarm ? null : state.alarmAt,
    timer: ringing.timer
      ? { ...state.timer, endsAt: null, remaining: null }
      : state.timer,
  };
}

export function pad(n: number) {
  return String(n).padStart(2, "0");
}
export function durationText(ms: number, fraction = false) {
  const seconds = fraction ? Math.floor(ms / 1000) : Math.ceil(ms / 1000);
  const time = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map(pad)
    .join(":");
  return fraction ? time + "." + pad(Math.floor(ms / 10) % 100) : time;
}
