import { apiFetch, handleApiError } from "@/lib/apiClient";
import type { Locale } from "@/lib/i18n";

export interface PushPublicKeyResponse {
  publicKey: string;
}

export const getPushPublicKey = async (): Promise<string> => {
  const response = await apiFetch("/api/push/public-key");

  if (!response.ok) {
    await handleApiError(response);
  }

  const data = (await response.json()) as PushPublicKeyResponse;
  return data.publicKey;
};

export const subscribeToPush = async (
  subscription: PushSubscription,
  language?: Locale
): Promise<void> => {
  const subscriptionJson =
    typeof subscription.toJSON === "function" ? subscription.toJSON() : subscription;
  const response = await apiFetch("/api/push/subscribe", {
    method: "POST",
    body: JSON.stringify({ ...subscriptionJson, language }),
  });

  if (!response.ok) {
    await handleApiError(response);
  }
};

export const unsubscribeFromPush = async (endpoint: string): Promise<void> => {
  const response = await apiFetch("/api/push/subscribe", {
    method: "DELETE",
    body: JSON.stringify({ endpoint }),
  });

  if (!response.ok) {
    await handleApiError(response);
  }
};

export const sendTestPush = async (): Promise<void> => {
  const response = await apiFetch("/api/push/test", {
    method: "POST",
  });

  if (!response.ok) {
    await handleApiError(response);
  }
};
