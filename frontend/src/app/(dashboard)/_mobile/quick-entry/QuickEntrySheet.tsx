"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { useLanguage } from "@/context/LanguageContext";
import { useMobileChrome } from "@/context/MobileChromeContext";
import { usePrivacy } from "@/context/PrivacyContext";
import { useDebtPartners } from "@/features/debt/hooks/useDebtPartners";
import {
  buildQuickEntryRequest,
  chooseSplit,
  createQuickEntryState,
  flipCell,
  pressKey,
  validateQuickEntry,
  type QuickEntryState,
} from "@/features/transaction/model/quickEntry";
import { useWallets } from "@/features/wallet/hooks/useWallets";
import { usePhysicalKeypad } from "@/hooks/usePhysicalKeypad";
import { toast } from "sonner";
import { QuickEntryForm, QuickEntryFooter } from "./QuickEntryForm";
import { QuickEntryPicker } from "./QuickEntryPicker";
import type { QuickEntryView } from "./QuickEntryRows";
import { QuickEntrySplitPanel } from "./QuickEntrySplitPanel";
import { readQuickEntryDefaults, resolveDefaultId, type QuickEntryDefaults } from "./quickEntryDefaults";
import { entryTitle } from "./entryTitle";
import { quickEntryHint } from "./quickEntryHint";
import { useQuickEntrySave } from "./useQuickEntrySave";

export function QuickEntrySheet() {
  const { quickEntry, closeQuickEntry } = useMobileChrome();
  // Keep the last request mounted so the sheet can play its slide-out; a new request remounts the body.
  const [session, setSession] = useState<{ id: number; request: NonNullable<typeof quickEntry> } | null>(null);
  // Unmount once the slide-out has played so closed state never holds wallet/partner fetches.
  useEffect(() => {
    if (quickEntry) {
      // The old render-phase update lost the session on a fresh page load, so the first tap opened nothing.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSession((prev) => ({ id: (prev?.id ?? 0) + 1, request: quickEntry }));
      return;
    }
    const timer = setTimeout(() => setSession(null), 400);
    return () => clearTimeout(timer);
  }, [quickEntry]);
  if (!session) return null;
  return <QuickEntryBody key={session.id} request={session.request} open={quickEntry !== null} onClose={closeQuickEntry} />;
}

function QuickEntryBody({ request, open, onClose }: { request: NonNullable<ReturnType<typeof useMobileChrome>["quickEntry"]>; open: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const q = t.mobile.quick;
  const { hideAmount, tempShow } = usePrivacy();
  const { data: wallets, isLoading: walletsLoading } = useWallets();
  const { partners, isLoading: partnersLoading } = useDebtPartners();
  const { save, isSaving } = useQuickEntrySave();
  const [defaults] = useState<QuickEntryDefaults>(() => readQuickEntryDefaults());
  const [raw, setState] = useState<QuickEntryState>(() =>
    createQuickEntryState(
      // A repay prefill would leak the outstanding balance while amounts are hidden.
      hideAmount && !tempShow && request.mode === "repay" ? { ...request, amount: undefined } : request,
      { walletId: defaults.walletId, partnerId: defaults.partnerId }
    )
  );
  const [view, setView] = useState<QuickEntryView>("entry");
  const [flips, setFlips] = useState(0);
  const [bump, setBump] = useState(0);
  const [memoFocused, setMemoFocused] = useState(false);

  // Default order: stored default, first recent, first eligible. A stale id (deleted wallet or partner) falls through.
  const children = useMemo(() => wallets.filter((w) => w.parentWalletId), [wallets]);
  const state = useMemo(() => {
    return {
      ...raw,
      walletId: resolveDefaultId(raw.walletId, defaults.recentWalletIds, children),
      partnerId: resolveDefaultId(raw.partnerId, defaults.recentPartnerIds, partners),
    };
  }, [raw, defaults, children, partners]);
  const wallet = wallets.find((w) => w.id === state.walletId);
  const toWallet = wallets.find((w) => w.id === state.toWalletId);
  const partner = partners.find((p) => p.id === state.partnerId);

  const masked = hideAmount && !tempShow;
  const fmt = useCallback(
    (n: number) => (masked ? "••••" : `${n.toLocaleString("en-US")} ${t.mobile.common.currency}`),
    [masked, t.mobile.common.currency]
  );

  const ctx = { partnerBalance: partner?.balance };
  const issue = validateQuickEntry(state, ctx, children.map((w) => w.id));
  const hint = quickEntryHint({ q, state, issue, walletsLoading, childCount: children.length, partnersLoading, partnerCount: partners.length });

  const onKey = useCallback((key: string) => {
    setState((s) => pressKey(s, key));
    setBump((b) => b + 1);
  }, []);
  usePhysicalKeypad(view === "entry" || (view === "split" && state.split === "custom"), onKey);

  const onSave = async () => {
    if (issue) return;
    const result = await save(buildQuickEntryRequest(state, ctx));
    if (!result.ok) return;
    if (result.notificationMessage) toast.message(result.notificationMessage);
    onClose();
  };

  const pick = (apply: (s: QuickEntryState) => QuickEntryState) => {
    setState(apply);
    setView("entry");
  };

  const sheet = (content: React.ReactNode, footer?: React.ReactNode) => (
    <BottomSheet open={open} onOpenChange={(o) => !o && onClose()} title={q.sheetLabel} hideTitle footer={footer} tall>
      {content}
    </BottomSheet>
  );

  if (view === "pickWallet" || view === "pickToWallet") {
    const isTo = view === "pickToWallet";
    return sheet(
      <QuickEntryPicker
        kind="wallet"
        wallets={wallets}
        partners={partners}
        selectedId={isTo ? state.toWalletId : state.walletId}
        recentIds={defaults.recentWalletIds}
        fmt={fmt}
        onSelect={(id) => pick((s) => (isTo ? { ...s, toWalletId: id } : { ...s, walletId: id }))}
        onBack={() => setView("entry")}
      />
    );
  }
  if (view === "pickPartner") {
    return sheet(
      <QuickEntryPicker
        kind="partner"
        wallets={wallets}
        partners={partners}
        selectedId={state.partnerId}
        recentIds={defaults.recentPartnerIds}
        fmt={fmt}
        onSelect={(id) => pick((s) => ({ ...s, partnerId: id }))}
        onBack={() => setView("entry")}
      />
    );
  }
  if (view === "split") {
    return sheet(
      <QuickEntrySplitPanel
        state={state}
        partnerName={partner?.name ?? t.mobile.common.unknown}
        bump={bump}
        fmt={fmt}
        onChoose={(split) => {
          setState((s) => chooseSplit(s, split));
          if (split !== "custom") setView("entry");
        }}
        onBack={() => setView("entry")}
      />,
      state.split === "custom" ? (
        <QuickEntryFooter showKeys canSave onKey={onKey} onSave={() => setView("entry")} isSaving={false} />
      ) : undefined
    );
  }

  const title = entryTitle(state, partner?.name ?? "", ctx.partnerBalance ?? 0, q);
  return sheet(
    <>
      {title && <p className="pb-1 text-center text-xl font-bold">{title}</p>}
      <QuickEntryForm
        state={state}
        ctx={ctx}
        wallet={wallet}
        toWallet={toWallet}
        partner={partner}
        hint={hint}
        flips={flips}
        bump={bump}
        fmt={fmt}
        onFlip={(cell) => {
          setState((s) => flipCell(s, cell));
          setFlips((f) => f + 1);
          navigator.vibrate?.(10);
        }}
        onFocusAmount={() => setState((s) => ({ ...s, focus: "amount" }))}
        onOpen={setView}
        onSwap={() => setState((s) => ({ ...s, walletId: state.toWalletId, toWalletId: state.walletId }))}
        onMemo={(memo) => setState((s) => ({ ...s, memo }))}
        onMemoFocus={setMemoFocused}
        onGroup={(groupId) => setState((s) => ({ ...s, groupId }))}
      />
    </>,
    <QuickEntryFooter showKeys={!memoFocused} canSave={issue === null} isSaving={isSaving} onKey={onKey} onSave={onSave} />
  );
}
