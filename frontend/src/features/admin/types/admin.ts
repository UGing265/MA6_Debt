import type { PresencePage } from "@/features/presence/types/presence";

export type AdminUserStatus = "online" | "today" | "idle" | "signedOut" | "locked";
export type AdminUserStatusFilter = AdminUserStatus | "all";

export type AdminActivityType = "login" | "logout" | "write" | "view" | "locked" | "unlocked";
export type AdminActivityTypeFilter = AdminActivityType | "all";

export interface AdminUser {
  id: string;
  name: string;
  email: string | null;
  status: AdminUserStatus;
  page: PresencePage | null;
  device: string | null;
  lastSeenAt: string | null;
  createdAt: string;
}

export interface AdminUserCounts {
  all: number;
  online: number;
  today: number;
  idle: number;
  signedOut: number;
  locked: number;
}

export interface AdminUsersResponse {
  counts: AdminUserCounts;
  users: AdminUser[];
}

export interface AdminActivityItem {
  id: string;
  userId: string;
  userName: string;
  type: AdminActivityType;
  page: PresencePage | null;
  device: string | null;
  createdAt: string;
}

export interface AdminActivityResponse {
  items: AdminActivityItem[];
  hasMore: boolean;
}
