import { ScrollText, Users } from "lucide-react";

export const ADMIN_NAV_ITEMS = [
  { key: "users", href: "/admin", icon: Users },
  { key: "activity", href: "/admin/activity", icon: ScrollText },
] as const;

export function isAdminNavActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}
