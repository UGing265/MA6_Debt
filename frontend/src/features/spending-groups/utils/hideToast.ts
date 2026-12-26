import { toast } from "sonner";
import { triggerSpendingGroupsRefresh } from "../hooks/useSpendingGroups";

/** Toast shown after a group or big group was hidden; Undo shows it again and refreshes the lists. */
export function toastHidden(message: string, undoLabel: string, failed: string, show: () => Promise<unknown>) {
  toast.success(message, {
    action: {
      label: undoLabel,
      onClick: () => {
        show()
          .then(triggerSpendingGroupsRefresh)
          .catch(() => toast.error(failed));
      },
    },
  });
}
