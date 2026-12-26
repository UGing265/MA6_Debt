"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { BottomSheet } from "@/components/mobile/BottomSheet";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLanguage } from "@/context/LanguageContext";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useSpendingGroups } from "../hooks/useSpendingGroups";
import type { BigGroup, SpendingGroup } from "../types/spendingGroups";
import { BigGroupForm } from "./BigGroupForm";
import { GroupForm } from "./GroupForm";
import { PickerList } from "./PickerList";

interface SpendingGroupPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string | null;
  onSelect: (id: string | null) => void;
}

type View =
  | { type: "list" }
  | { type: "group"; group?: SpendingGroup; bigId?: string }
  | { type: "big"; big?: BigGroup };

/** Sheet on mobile, dialog on web. Fetches only while open. */
export function SpendingGroupPicker({ open, onOpenChange, value, onSelect }: SpendingGroupPickerProps) {
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  const [view, setView] = useState<View>({ type: "list" });
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setView({ type: "list" });
  }

  const f = t.spendingGroups.form;
  const title = {
    list: t.spendingGroups.picker.title,
    group: view.type === "group" && view.group ? f.editGroup : f.newGroup,
    big: view.type === "big" && view.big ? f.editBigGroup : f.newBigGroup,
  }[view.type];

  const body = (
    <PickerBody
      view={view}
      setView={setView}
      value={value}
      onPick={(id) => {
        onSelect(id);
        onOpenChange(false);
      }}
    />
  );

  if (isMobile) {
    return (
      <BottomSheet open={open} onOpenChange={onOpenChange} title={title} tall={view.type === "list"}>
        {body}
      </BottomSheet>
    );
  }
  if (!open || typeof document === "undefined") return null;
  // Portal: the picker can open inside a transformed or clipped form container.
  return createPortal(
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent role="dialog" aria-modal="true" aria-label={title} className="max-h-[85vh] overflow-y-auto">
        <DialogClose onClose={() => onOpenChange(false)} />
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>,
    document.body
  );
}

interface PickerBodyProps {
  view: View;
  setView: (view: View) => void;
  value: string | null;
  onPick: (id: string | null) => void;
}

function PickerBody({ view, setView, value, onPick }: PickerBodyProps): ReactNode {
  const { t } = useLanguage();
  const { data, isLoading, error, refetch } = useSpendingGroups();
  const toList = () => setView({ type: "list" });

  if (!data) {
    if (isLoading) return <p className="py-10 text-center text-pencil-gray">{t.spendingGroups.loading}</p>;
    return (
      <div className="space-y-3 py-8 text-center">
        <p className="font-semibold text-support-red">{error ?? t.spendingGroups.loadFailed}</p>
        <button type="button" onClick={() => void refetch()} className="min-h-11 cursor-pointer rounded-2xl bg-white px-5 font-bold">
          {t.spendingGroups.retry}
        </button>
      </div>
    );
  }
  if (view.type === "group") {
    return (
      <GroupForm
        bigGroups={data.bigGroups}
        group={view.group}
        bigId={view.bigId}
        onDone={(id) => (view.group ? toList() : onPick(id))}
        onCancel={toList}
      />
    );
  }
  if (view.type === "big") return <BigGroupForm big={view.big} onDone={toList} onCancel={toList} />;
  return (
    <PickerList
      data={data}
      value={value}
      onSelect={onPick}
      onAddGroup={(bigId) => setView({ type: "group", bigId })}
      onEditGroup={(group) => setView({ type: "group", group })}
      onAddBig={() => setView({ type: "big" })}
      onEditBig={(big) => setView({ type: "big", big })}
    />
  );
}
