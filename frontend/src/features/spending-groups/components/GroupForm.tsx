"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import { createBigGroup, createGroup, updateGroup } from "../api/spendingGroups";
import { triggerSpendingGroupsRefresh } from "../hooks/useSpendingGroups";
import { toastHidden } from "../utils/hideToast";
import type { BigGroup, SpendingGroup } from "../types/spendingGroups";
import { GROUP_ICON_KEYS, groupIcon } from "../utils/palette";
import {
  ColorSwatches,
  FieldLabel,
  FormActions,
  NAME_MAX,
  SelectField,
  SwitchCard,
  TextField,
} from "./GroupFormFields";
import { cn } from "@/lib/utils";

const NEW_BIG = "__new__";

interface GroupFormProps {
  bigGroups: BigGroup[];
  /** Edit this group; omit to create one. */
  group?: SpendingGroup;
  /** Preselected big group when creating from a big group header. */
  bigId?: string;
  /** Receives the saved group id. */
  onDone: (groupId: string) => void;
  onCancel: () => void;
}

export function GroupForm({ bigGroups, group, bigId, onDone, onCancel }: GroupFormProps) {
  const { t } = useLanguage();
  const f = t.spendingGroups.form;
  const ownerId = group ? bigGroups.find((b) => b.groups.some((g) => g.id === group.id))?.id : undefined;
  const [name, setName] = useState(group?.name ?? "");
  const [icon, setIcon] = useState(group?.icon ?? GROUP_ICON_KEYS[0]);
  const [big, setBig] = useState(ownerId ?? bigId ?? bigGroups.find((b) => !b.isArchived)?.id ?? NEW_BIG);
  const [newBigName, setNewBigName] = useState("");
  const [newBigColor, setNewBigColor] = useState(0);
  const [hidden, setHidden] = useState(group?.isArchived ?? false);
  const [errors, setErrors] = useState<{ name?: string; newBig?: string }>({});
  const [saving, setSaving] = useState(false);

  const options = bigGroups
    .filter((b) => !b.isArchived || b.id === ownerId)
    .map((b) => ({ value: b.id, label: b.name }))
    .concat({ value: NEW_BIG, label: f.createBigGroupInline });

  const check = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return f.nameRequired;
    return trimmed.length > NAME_MAX ? f.nameTooLong : undefined;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = { name: check(name), newBig: big === NEW_BIG ? check(newBigName) : undefined };
    setErrors(next);
    if (next.name || next.newBig) return;
    setSaving(true);
    try {
      const bigGroupId =
        big === NEW_BIG
          ? (await createBigGroup({ name: newBigName.trim(), color: newBigColor, countsTowardDailyLimit: true })).id
          : big;
      const input = { name: name.trim(), icon, bigGroupId };
      const saved = group
        ? await updateGroup(group.id, { ...input, isArchived: hidden })
        : await createGroup(input);
      triggerSpendingGroupsRefresh();
      if (group && hidden && !group.isArchived) {
        toastHidden(f.hiddenToast.replace("{name}", input.name), f.undo, t.spendingGroups.saveFailed, () =>
          updateGroup(group.id, { ...input, isArchived: false })
        );
      }
      onDone(saved.id);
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
          setErrors((s) => ({ ...s, name: undefined }));
        }}
        error={errors.name}
      />
      <div>
        <FieldLabel>{f.icon}</FieldLabel>
        <div role="group" aria-label={f.icon} className="grid grid-cols-7 gap-1.5">
          {GROUP_ICON_KEYS.map((key) => {
            const Glyph = groupIcon(key);
            const on = icon === key;
            return (
              <button
                key={key}
                type="button"
                aria-label={t.spendingGroups.icons[key]}
                title={t.spendingGroups.icons[key]}
                aria-pressed={on}
                onClick={() => setIcon(key)}
                className={cn(
                  "grid h-11 cursor-pointer place-items-center rounded-xl border transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-amber-ink",
                  on ? "border-ink-black bg-ink-black text-white" : "border-paper-line bg-white"
                )}
              >
                <Glyph className="size-5" aria-hidden />
              </button>
            );
          })}
        </div>
      </div>
      <SelectField label={f.bigGroup} value={big} onChange={setBig} options={options} />
      {big === NEW_BIG && (
        <div className="space-y-4">
          <TextField
            label={f.newBigGroup}
            value={newBigName}
            onChange={(v) => {
              setNewBigName(v);
              setErrors((s) => ({ ...s, newBig: undefined }));
            }}
            error={errors.newBig}
          />
          <ColorSwatches value={newBigColor} onChange={setNewBigColor} />
        </div>
      )}
      {group && <SwitchCard label={f.hide} sub={f.hideSub} checked={hidden} onChange={setHidden} />}
      <FormActions saving={saving} onCancel={onCancel} />
    </form>
  );
}
