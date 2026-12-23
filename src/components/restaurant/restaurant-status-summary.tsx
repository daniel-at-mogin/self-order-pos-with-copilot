import { cn } from "cn";
import { formatJakartaDateTime } from "@/lib/time/jakarta";
import type { RestaurantStatusCode } from "@/modules/restaurant/status";
import type { RestaurantStatusDto } from "@/modules/restaurant/service";

const BADGE_STYLES = {
  OPEN: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
  TEMPORARILY_CLOSED:
    "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100",
  OUTSIDE_HOURS: "bg-muted text-muted-foreground",
} as const satisfies Record<RestaurantStatusCode, string>;

function describe(status: RestaurantStatusDto): string {
  if (status.temporaryClose) {
    return `Alasan: ${status.temporaryClose.reasonLabel}. Dibuka otomatis pada ${formatJakartaDateTime(new Date(status.temporaryClose.until))} WIB, atau lebih awal jika Admin membuka kembali.`;
  }
  if (status.code === "OPEN") return "Pesanan baru dapat diterima.";
  if (status.nextOpeningAt) {
    return `Buka kembali pada ${formatJakartaDateTime(new Date(status.nextOpeningAt))} WIB.`;
  }
  return "Jam operasional belum diatur.";
}

export function RestaurantStatusSummary({
  status,
}: {
  status: RestaurantStatusDto;
}) {
  return (
    <div className="grid gap-1" role="status">
      <span
        className={cn(
          "w-fit rounded-full px-2.5 py-0.5 text-sm font-medium",
          BADGE_STYLES[status.code],
        )}
      >
        {status.label}
      </span>
      <p className="text-sm text-muted-foreground">{describe(status)}</p>
    </div>
  );
}
