const RECENT_WALLETS_KEY = "ma6.recentWalletIds";
const RECENT_PARTNERS_KEY = "ma6.recentPartnerIds";
const RECENT_MAX = 3;

export interface QuickEntryDefaults {
  walletId: string;
  partnerId: string;
  recentWalletIds: string[];
  recentPartnerIds: string[];
}

function readIds(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function readQuickEntryDefaults(): QuickEntryDefaults {
  if (typeof window === "undefined") {
    return { walletId: "", partnerId: "", recentWalletIds: [], recentPartnerIds: [] };
  }
  return {
    walletId: localStorage.getItem("defaultWalletId") ?? "",
    partnerId: localStorage.getItem("defaultPartnerId") ?? "",
    recentWalletIds: readIds(RECENT_WALLETS_KEY),
    recentPartnerIds: readIds(RECENT_PARTNERS_KEY),
  };
}

function pushRecent(key: string, id: string) {
  const next = [id, ...readIds(key).filter((x) => x !== id)].slice(0, RECENT_MAX);
  localStorage.setItem(key, JSON.stringify(next));
}

export const pushRecentWallet = (id: string) => pushRecent(RECENT_WALLETS_KEY, id);
export const pushRecentPartner = (id: string) => pushRecent(RECENT_PARTNERS_KEY, id);

/** Stored default, then first recent, then first eligible; stale ids (deleted items) fall through. */
export function resolveDefaultId(id: string, recent: string[], all: { id: string }[]): string {
  const exists = (x: string) => all.some((o) => o.id === x);
  return [id, ...recent, all[0]?.id ?? ""].find((x) => x && exists(x)) ?? "";
}
