import { cn } from "@/lib/utils";
import type { AdminUser } from "../types/admin";

const statusTone: Record<AdminUser["status"], string> = {
  online: "text-money-green",
  today: "text-pencil-gray",
  idle: "text-amber-ink",
  signedOut: "text-pencil-gray",
  locked: "text-support-red",
};

/** Status text, with a pulsing dot while the user is online. */
export function AdminStatus({ status, label }: { status: AdminUser["status"]; label: string }) {
  return (
    <span className={cn("flex items-center gap-2 text-sm font-bold", statusTone[status])}>
      {status === "online" && (
        <span className="relative flex size-2.5 flex-none" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-money-green opacity-60 [animation-duration:2s] motion-reduce:hidden" />
          <span className="relative inline-flex size-2.5 rounded-full bg-money-green" />
        </span>
      )}
      {label}
    </span>
  );
}
