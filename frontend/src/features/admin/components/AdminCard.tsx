import type { ReactNode } from "react";

/** The history page card from md up; on phones the content sits directly on the page, as in the user app. */
export function AdminCard({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-3 md:space-y-6 md:rounded-2xl md:border md:border-gray-200 md:bg-white md:p-6 md:shadow-sm">
      {children}
    </div>
  );
}

export function AdminToolbar({ children }: { children: ReactNode }) {
  return <div className="flex flex-col md:flex-row md:items-center md:justify-between md:gap-4">{children}</div>;
}

export const adminListClass = "overflow-hidden rounded-2xl bg-white md:rounded-xl md:border md:border-gray-200";
