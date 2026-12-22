import {
  Armchair,
  ChefHat,
  ClipboardList,
  Clock,
  History,
  LayoutDashboard,
  LayoutTemplate,
  Receipt,
  ScrollText,
  TicketPercent,
  UserRound,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import type { Enums } from "@/lib/supabase/database.types";

export const ROLE_HOME_PATHS = {
  ADMIN: "/admin",
  STAFF: "/staff",
} as const satisfies Record<Enums<"staff_role">, string>;

export const ROLE_LABELS = {
  ADMIN: "Admin",
  STAFF: "Staff",
} as const satisfies Record<Enums<"staff_role">, string>;

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** False until the module's page is built; rendered as a disabled item. */
  available: boolean;
  /** Section home pages match exactly so they are not active on every child route. */
  exact?: boolean;
};

export type NavGroup = {
  label: string;
  items: readonly NavItem[];
};

export const ADMIN_NAV: readonly NavGroup[] = [
  {
    label: "Ringkasan",
    items: [
      {
        label: "Dashboard",
        href: "/admin",
        icon: LayoutDashboard,
        available: true,
        exact: true,
      },
    ],
  },
  {
    label: "Penjualan",
    items: [
      {
        label: "Pesanan",
        href: "/admin/orders",
        icon: ClipboardList,
        available: false,
      },
      {
        label: "Transaksi",
        href: "/admin/transactions",
        icon: Receipt,
        available: false,
      },
    ],
  },
  {
    label: "Data Master",
    items: [
      {
        label: "Meja",
        href: "/admin/tables",
        icon: Armchair,
        available: false,
      },
      {
        label: "Kategori & Menu",
        href: "/admin/menus",
        icon: UtensilsCrossed,
        available: false,
      },
      {
        label: "Template Menu",
        href: "/admin/menu-templates",
        icon: LayoutTemplate,
        available: false,
      },
    ],
  },
  {
    label: "Promosi",
    items: [
      {
        label: "Voucher",
        href: "/admin/vouchers",
        icon: TicketPercent,
        available: false,
      },
    ],
  },
  {
    label: "Pengaturan",
    items: [
      {
        label: "Jam Operasional",
        href: "/admin/operating-hours",
        icon: Clock,
        available: false,
      },
      { label: "Staf", href: "/admin/staff", icon: Users, available: false },
      {
        label: "Audit Log",
        href: "/admin/audit-logs",
        icon: ScrollText,
        available: false,
      },
    ],
  },
];

export const STAFF_NAV: readonly NavItem[] = [
  {
    label: "Antrean Pesanan",
    href: "/staff",
    icon: ChefHat,
    available: true,
    exact: true,
  },
  {
    label: "Riwayat Pesanan",
    href: "/staff/history",
    icon: History,
    available: false,
  },
  {
    label: "Profil Akun",
    href: "/staff/profile",
    icon: UserRound,
    available: true,
  },
];

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (pathname === item.href) return true;
  return !item.exact && pathname.startsWith(`${item.href}/`);
}

export function findActiveNavItem(
  pathname: string,
  items: readonly NavItem[],
): NavItem | undefined {
  return items.find((item) => isNavItemActive(pathname, item));
}
