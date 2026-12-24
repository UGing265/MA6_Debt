"use client";

import { useCallback, useState } from "react";
import type { DebtPartner } from "@/features/debt/types/debtPartner";
import { usePhysicalKeypad } from "@/hooks/usePhysicalKeypad";
import { applyKeypadKey } from "@/lib/utils/keypadValue";

const MAX_AMOUNT = 999_999_999_999;

/** Form fields, reset each time the sheet opens, plus keypad handling for the amount. */
export function usePartnerFormState(open: boolean, partner: DebtPartner | null) {
  const [name, setName] = useState("");
  const [side, setSide] = useState<"theyOwe" | "iOwe">("theyOwe");
  const [amount, setAmount] = useState(0);
  const [keypad, setKeypad] = useState(false);
  const [fresh, setFresh] = useState(true);
  const [bump, setBump] = useState(0);
  const [wasOpen, setWasOpen] = useState(false);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName(partner?.name ?? "");
      setSide(partner && partner.balance < 0 ? "iOwe" : "theyOwe");
      setAmount(partner ? Math.abs(partner.balance) : 0);
      setKeypad(false);
      setFresh(true);
    }
  }

  const onKey = useCallback(
    (key: string) => {
      setAmount((v) => applyKeypadKey(v, key, { fresh, max: MAX_AMOUNT }));
      setFresh(false);
      setBump((n) => n + 1);
    },
    [fresh]
  );
  usePhysicalKeypad(open && keypad, onKey);

  // Same sign convention as HybridBalanceInput: + receivable, - payable.
  const balance = side === "iOwe" ? -amount : amount;
  return { name, setName, side, setSide, amount, keypad, setKeypad, bump, onKey, balance };
}
