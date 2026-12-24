"use client";

import { Trash2 } from "lucide-react";
import { ActionSheet } from "@/components/mobile/ActionSheet";
import { useLanguage } from "@/context/LanguageContext";
import { useDebtPartners } from "@/features/debt/hooks/useDebtPartners";
import type { DebtPartner } from "@/features/debt/types/debtPartner";

interface MobilePartnerDeleteConfirmProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partner: DebtPartner | null;
  onDeleted: (partner: DebtPartner) => void;
}

export function MobilePartnerDeleteConfirm({ open, onOpenChange, partner, onDeleted }: MobilePartnerDeleteConfirmProps) {
  const { t } = useLanguage();
  const s = t.mobile.partnerSheet;
  const { removePartner } = useDebtPartners();
  return (
    <ActionSheet
      open={open}
      onOpenChange={onOpenChange}
      title={s.deleteTitle}
      sub={s.deleteSub}
      items={
        partner
          ? [
              {
                key: "delete",
                icon: <Trash2 />,
                label: s.delete,
                tone: "danger",
                onSelect: () => {
                  removePartner(partner.id).then((ok) => ok && onDeleted(partner));
                },
              },
            ]
          : []
      }
    />
  );
}
