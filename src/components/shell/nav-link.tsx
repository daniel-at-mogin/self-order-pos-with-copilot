"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  isNavItemActive,
  type NavItem,
} from "@/lib/navigation/staff-navigation";

type NavLinkProps = {
  item: NavItem;
  onNavigate?: () => void;
  className?: string;
};

export function NavLink({ item, onNavigate, className }: NavLinkProps) {
  const pathname = usePathname();
  const Icon = item.icon;
  const base =
    "flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium";

  if (!item.available) {
    return (
      <span
        aria-disabled="true"
        className={cn(
          base,
          "cursor-not-allowed text-muted-foreground",
          className,
        )}
      >
        <Icon aria-hidden="true" className="size-4" />
        <span>{item.label}</span>
        <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs">
          Segera
        </span>
      </span>
    );
  }

  const active = isNavItemActive(pathname, item);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        base,
        "outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active
          ? "bg-primary text-primary-foreground"
          : "text-foreground hover:bg-muted",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      <span>{item.label}</span>
    </Link>
  );
}
