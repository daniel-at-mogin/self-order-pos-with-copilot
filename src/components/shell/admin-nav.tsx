"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { NavLink } from "@/components/shell/nav-link";
import { Button } from "@/components/ui/button";
import {
  ADMIN_NAV,
  findActiveNavItem,
} from "@/lib/navigation/staff-navigation";

function AdminNavGroups({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="grid gap-5">
      {ADMIN_NAV.map((group) => (
        <div key={group.label} className="grid gap-1">
          <p className="px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {group.label}
          </p>
          <ul className="grid gap-1">
            {group.items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function AdminSidebarNav() {
  return (
    <nav aria-label="Navigasi Admin">
      <AdminNavGroups />
    </nav>
  );
}

export function AdminMobileNav() {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="lg:hidden">
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        aria-label={open ? "Tutup menu" : "Buka menu"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </Button>
      {open ? (
        <nav
          id={panelId}
          aria-label="Navigasi Admin"
          className="absolute inset-x-0 top-full z-20 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b bg-background p-4 shadow-md"
        >
          <AdminNavGroups onNavigate={() => setOpen(false)} />
        </nav>
      ) : null}
    </div>
  );
}

const ADMIN_NAV_ITEMS = ADMIN_NAV.flatMap((group) => group.items);

export function AdminPageTitle() {
  const pathname = usePathname();
  const item = findActiveNavItem(pathname, ADMIN_NAV_ITEMS);
  return (
    <p className="truncate text-base font-semibold">{item?.label ?? "Admin"}</p>
  );
}
