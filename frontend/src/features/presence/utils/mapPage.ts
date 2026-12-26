import type { PresencePage } from "../types/presence";

export function presencePageForPath(pathname: string): PresencePage {
  if (pathname === "/" || pathname === "/dashboard" || pathname === "/wallets/dashboard") return "home";
  if (pathname === "/quick-deduct" || pathname.startsWith("/quick-deduct/")) return "quick";
  if (pathname === "/history" || pathname.startsWith("/history/")) return "history";
  if (pathname === "/wallets" || pathname.startsWith("/wallets/")) return "wallets";
  if (pathname === "/partners" || pathname.startsWith("/partners/")) return "partners";
  if (pathname === "/transfer" || pathname.startsWith("/transfer/")) return "transfers";
  if (pathname === "/profile" || pathname.startsWith("/profile/")) return "profile";
  if (pathname === "/help" || pathname.startsWith("/help/")) return "help";
  return "other";
}
