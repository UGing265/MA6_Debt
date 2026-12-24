"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export interface MobileHeaderConfig {
  title: string;
  backHref?: string;
  action?: { icon: ReactNode; label: string; onPress: () => void };
}

export type QuickEntryMode = "out" | "in" | "debt" | "move" | "repay";

export interface QuickEntryRequest {
  mode: QuickEntryMode;
  walletId?: string;
  partnerId?: string;
  amount?: number;
}

interface MobileChromeActions {
  quickEntry: QuickEntryRequest | null;
  openQuickEntry: (req: QuickEntryRequest) => void;
  closeQuickEntry: () => void;
  moreOpen: boolean;
  setMoreOpen: (open: boolean) => void;
}

type SetHeader = (config: MobileHeaderConfig | null) => void;

// Three contexts so a screen that only registers its header never re-renders on chrome changes.
const HeaderValueContext = createContext<MobileHeaderConfig | null>(null);
const HeaderSetterContext = createContext<SetHeader>(() => {});
const ActionsContext = createContext<MobileChromeActions>({
  quickEntry: null,
  openQuickEntry: () => {},
  closeQuickEntry: () => {},
  moreOpen: false,
  setMoreOpen: () => {},
});

export function MobileChromeProvider({ children }: { children: ReactNode }) {
  const [header, setHeader] = useState<MobileHeaderConfig | null>(null);
  const [quickEntry, setQuickEntry] = useState<QuickEntryRequest | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);

  const openQuickEntry = useCallback((req: QuickEntryRequest) => {
    setMoreOpen(false);
    setQuickEntry(req);
  }, []);
  const closeQuickEntry = useCallback(() => setQuickEntry(null), []);

  const actions = useMemo(
    () => ({ quickEntry, openQuickEntry, closeQuickEntry, moreOpen, setMoreOpen }),
    [quickEntry, openQuickEntry, closeQuickEntry, moreOpen]
  );

  return (
    <HeaderSetterContext.Provider value={setHeader}>
      <HeaderValueContext.Provider value={header}>
        <ActionsContext.Provider value={actions}>{children}</ActionsContext.Provider>
      </HeaderValueContext.Provider>
    </HeaderSetterContext.Provider>
  );
}

/** Screens call this to set the mobile top bar. Memoize `config` to avoid re-registering each render. */
export function useMobileHeader(config: MobileHeaderConfig) {
  const setHeader = useContext(HeaderSetterContext);
  useEffect(() => {
    setHeader(config);
    return () => setHeader(null);
  }, [setHeader, config]);
}

export const useMobileHeaderValue = () => useContext(HeaderValueContext);
export const useMobileChrome = () => useContext(ActionsContext);
