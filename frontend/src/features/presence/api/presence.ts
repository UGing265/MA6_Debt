import { apiFetch } from "@/lib/apiClient";
import type { PresencePage } from "../types/presence";

export const sendPresence = async (page: PresencePage): Promise<void> => {
  await apiFetch("/api/presence", {
    method: "POST",
    body: JSON.stringify({ page }),
  });
};
