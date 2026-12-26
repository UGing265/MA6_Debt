"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { createBigGroup, updateBigGroup } from "../api/spendingGroups";
import { triggerSpendingGroupsRefresh } from "../hooks/useSpendingGroups";
import { toastHidden } from "../utils/hideToast";
import type { BigGroup } from "../types/spendingGroups";
import { ColorSwatches, FormActions, NAME_MAX, SwitchCard, TextField } from "./GroupFormFields";

interface BigGroupFormProps {
  /** Edit this big group; omit to create one. */
  big?: BigGroup;
  onDone: () => void;
  onCancel: () => void;
}

export function BigGroupForm({ big, onDone, onCancel }: BigGroupFormProps) {
  const { t } = useLanguage();
  const f = t.spendingGroups.form;
  const [name, setName] = useState(big?.name ?? "");
  const [color, setColor] = useState(big?.color ?? 0);
  const [counts, setCounts] = useState(big?.countsTowardDailyLimit ?? true);
  const [hidden, setHidden] = useState(big?.isArchived ?? false);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return setError(f.nameRequired);
    if (trimmed.length > NAME_MAX) return setError(f.nameTooLong);
    setSaving(true);
    try {
      const input = { name: trimmed, color, countsTowardDailyLimit: counts };
      if (big) await updateBigGroup(big.id, { ...input, isArchived: hidden });
      else await createBigGroup(input);
      triggerSpendingGroupsRefresh();
      if (big && hidden && !big.isArchived) {
        toastHidden(f.hiddenToast.replace("{name}", input.name), f.undo, t.spendingGroups.saveFailed, () =>
          updateBigGroup(big.id, { ...input, isArchived: false })
        );
      }
      onDone();
    } catch (err: unknown) {
      toast.error(parseErrorResponse(err).general || t.spendingGroups.saveFailed);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4 pb-2">
      <TextField
        label={f.name}
        value={name}
        onChange={(v) => {
          setName(v);
          setError(undefined);
        }}
        error={error}
      />
      <ColorSwatches value={color} onChange={setColor} />
      <SwitchCard label={f.countsTowardLimit} checked={counts} onChange={setCounts} />
      {big && <SwitchCard label={f.hide} sub={f.hideSub} checked={hidden} onChange={setHidden} />}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}
