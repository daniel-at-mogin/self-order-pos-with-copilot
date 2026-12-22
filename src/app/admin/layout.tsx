import { Suspense } from "react";
import { AdminShell } from "@/components/shell/role-shells";
import { ShellLoading } from "@/components/shell/shell-parts";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<ShellLoading />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
