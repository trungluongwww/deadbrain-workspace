import {
  Wallet,
  NotebookPen,
  ListChecks,
  ChartNoAxesCombined,
  ArrowRightLeft,
  CalendarDays,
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
      id: "snapshot",
      title: "Snapshot",
      href: "/assets",
      icon: ChartNoAxesCombined,
    },
    {
      id: "transactions",
      title: "Giao dịch",
      href: "/assets?tab=transactions",
      icon: ArrowRightLeft,
    },
    {
      id: "expenses",
      title: "Chi tiêu",
      href: "/assets?tab=expenses",
      icon: CalendarDays,
    },
  ],
};

export const notes = { title: "Ghi chú", href: "/notes", icon: NotebookPen };
export const todos = { title: "Todo List", href: "/todos", icon: ListChecks };
export const menuItems: MenuItem[] = [assets, notes, todos];
