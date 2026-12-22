"use client";

import { NavLink } from "@/components/shell/nav-link";
import { STAFF_NAV } from "@/lib/navigation/staff-navigation";

export function StaffNav() {
  return (
    <nav aria-label="Navigasi Staf" className="overflow-x-auto">
      <ul className="flex gap-1">
        {STAFF_NAV.map((item) => (
          <li key={item.href} className="shrink-0">
            <NavLink item={item} className="min-h-11 text-base" />
          </li>
        ))}
      </ul>
    </nav>
  );
}
