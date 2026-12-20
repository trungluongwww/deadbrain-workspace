import {
  Wallet,
  ChartNoAxesCombined,
  NotebookPen,
  ListChecks,
  Settings,
  ArrowRightLeft,
  CalendarDays,
  Clock3,
  Youtube,
  type LucideIcon,
} from "lucide-react";
export type Destination = { title: string; href: string };
type MenuItem = Destination & { icon: LucideIcon; links?: Destination[] };

export const assets = {
  title: "Tài sản",
  href: "/assets",
  icon: Wallet,
  links: [
    {
      id: "transactions",
      title: "Giao dịch",
      href: "/assets?tab=transactions",
      icon: ArrowRightLeft,
    },
  ],
};

export const notes = { title: "Ghi chú", href: "/notes", icon: NotebookPen };
export const clock = { title: "Đồng hồ", href: "/clock", icon: Clock3 };
export const todos = { title: "Todo List", href: "/todos", icon: ListChecks };
export const expenses = {
  title: "Chi phí",
  href: "/expenses",
  icon: CalendarDays,
};
export const settings = { title: "Cài đặt", href: "/settings", icon: Settings };
export const youtube = { title: "YouTube", href: "/youtube", icon: Youtube };
export const markets = {
  title: "Thị trường",
  href: "/markets",
  icon: ChartNoAxesCombined,
};
export const menuItems: MenuItem[] = [
  assets,
  markets,
  expenses,
  todos,
  clock,
  notes,
  youtube,
  settings,
];
