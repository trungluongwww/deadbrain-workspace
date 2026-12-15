export const fmt = (n: number) => n.toLocaleString("vi-VN");
export const amount = (data: FormData, name: string) =>
  Number(String(data.get(name)).replaceAll(".", ""));
export const delta = (n: number) => (n > 0 ? "+" : "") + fmt(n) + " ₫";
export const when = (iso: string) => iso.split("-").reverse().join("/");
