import { apiFetch, handleApiError } from "@/lib/apiClient";
import type {
  AdminActivityResponse,
  AdminActivityType,
  AdminUserStatus,
  AdminUsersResponse,
} from "../types/admin";

const buildQuery = (params: Record<string, string | number | null | undefined>) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === null || value === undefined || value === "") return;
    query.set(key, String(value));
  });
  const serialized = query.toString();
  return serialized ? `?${serialized}` : "";
};

export const getAdminUsers = async (params: {
  search?: string;
  status?: AdminUserStatus;
}): Promise<AdminUsersResponse> => {
  const query = buildQuery({ search: params.search?.trim(), status: params.status });
  const response = await apiFetch(`/api/admin/users${query}`);

  if (!response.ok) {
    await handleApiError(response);
  }

  return response.json() as Promise<AdminUsersResponse>;
};

export const getAdminActivity = async (params: {
  search?: string;
  type?: AdminActivityType;
  userId?: string | null;
  before?: string;
  take?: number;
}): Promise<AdminActivityResponse> => {
  const query = buildQuery({
    search: params.search?.trim(),
    type: params.type,
    userId: params.userId,
    before: params.before,
    take: params.take,
  });
  const response = await apiFetch(`/api/admin/activity${query}`);

  if (!response.ok) {
    await handleApiError(response);
  }

  return response.json() as Promise<AdminActivityResponse>;
};

export const lockUser = async (userId: string): Promise<void> => {
  const response = await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}/lock`, {
    method: "POST",
  });

  if (!response.ok) {
    await handleApiError(response);
  }
};

export const unlockUser = async (userId: string): Promise<void> => {
  const response = await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}/unlock`, {
    method: "POST",
  });

  if (!response.ok) {
    await handleApiError(response);
  }
};
