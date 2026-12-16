import { SolarDate } from "@nghiavuive/lunar_date_vi";

export function lunarDay(year: number, month: number, day: number) {
  if (year < 1800 || year > 2199) return null;
  const lunar = new SolarDate({ year, month, day }).toLunarDate().get();
  // Tý = 0. Thanh Long starts at Tý in month 1, then advances two branches per month.
  const branch = (lunar.julian + 1) % 12;
  const position = (branch + 24 - 2 * (lunar.month - 1)) % 12;
  const lucky = [0, 1, 4, 5, 7, 10].includes(position);
  const date = `${lunar.day}/${lunar.month}`;
  return {
    lucky,
    short: date + (lunar.leap_month ? "N" : ""),
    label: `Âm lịch ${date}${lunar.leap_month ? " nhuận" : ""} · ${lucky ? "Hoàng đạo" : "Hắc đạo"}`,
  };
}
