import { Suspense } from "react";
import { StaffShell } from "@/components/shell/role-shells";
import { ShellLoading } from "@/components/shell/shell-parts";

export default function StaffLayout({ children }: LayoutProps<"/staff">) {
  return (
    <Suspense fallback={<ShellLoading />}>
      <StaffShell>{children}</StaffShell>
    </Suspense>
  );
}
