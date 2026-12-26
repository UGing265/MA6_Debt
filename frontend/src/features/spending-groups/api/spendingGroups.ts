import { apiFetch } from "@/lib/apiClient";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";
import type { TransactionDto } from "@/features/transaction/types/transaction";
import type {
  AdjustBalanceResult,
  BigGroup,
  BigGroupInput,
  GroupInput,
  SpendingByGroup,
  SpendingGroup,
  SpendingGroupsData,
} from "../types/spendingGroups";

async function request<T>(url: string, method: string, body?: unknown): Promise<T> {
  const response = await apiFetch(url, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      throw { message: `Request failed with status ${response.status}` };
    }
    throw { ...parseErrorResponse(errorData), raw: errorData };
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export const getSpendingGroups = () => request<SpendingGroupsData>("/api/spendinggroups", "GET");

export const createBigGroup = (data: BigGroupInput) =>
  request<BigGroup>("/api/spendinggroups/big", "POST", data);

export const updateBigGroup = (id: string, data: BigGroupInput & { isArchived: boolean }) =>
  request<BigGroup>(`/api/spendinggroups/big/${id}`, "PUT", data);

export const createGroup = (data: GroupInput) =>
  request<SpendingGroup>("/api/spendinggroups", "POST", data);

export const updateGroup = (id: string, data: GroupInput & { isArchived: boolean }) =>
  request<SpendingGroup>(`/api/spendinggroups/${id}`, "PUT", data);

/** Month is YYYY-MM in UTC+7. */
export const getSpendingByGroup = (month: string) =>
  request<SpendingByGroup>(`/api/transactions/spending-stats/by-group?month=${month}`, "GET");

/** Set or clear (null) the group of a transaction. Allowed in a locked month. */
export const changeTransactionGroup = (id: string, spendingGroupId: string | null) =>
  request<TransactionDto>(`/api/transactions/${id}/spending-group`, "PUT", { spendingGroupId });

/** Mark or unmark a transaction as a wallet adjustment. */
export const setTransactionAdjustment = (id: string, isBalanceAdjustment: boolean) =>
  request<TransactionDto>(`/api/transactions/${id}/balance-adjustment`, "PUT", { isBalanceAdjustment });

/** The server computes the difference. No row is added when it is 0. */
export const adjustWalletBalance = (walletId: string, actualBalance: number) =>
  request<AdjustBalanceResult>(`/api/wallets/${walletId}/adjust-balance`, "POST", { actualBalance });
