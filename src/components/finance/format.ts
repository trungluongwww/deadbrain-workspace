import { useLanguage } from "@/i18n";
export function useMoneyFormat() {
  const { locale, groupSeparator } = useLanguage();
  const fmt = (n: number) => n.toLocaleString(locale);
  const delta = (n: number) => (n > 0 ? "+" : "") + fmt(n) + " ₫";
  return { fmt, delta, groupSeparator };
}
export const amount = (data: FormData, name: string) => Number(data.get(name));
export const when = (iso: string) => iso.split("-").reverse().join("/");
