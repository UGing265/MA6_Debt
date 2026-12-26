export interface SpendingGroup {
  id: string;
  name: string;
  icon: string;
  isArchived: boolean;
}

export interface BigGroup {
  id: string;
  name: string;
  /** Palette index 0 to 5, see utils/palette. */
  color: number;
  countsTowardDailyLimit: boolean;
  isArchived: boolean;
  groups: SpendingGroup[];
}

export interface SpendingGroupsData {
  bigGroups: BigGroup[];
  suggestedGroupIds: string[];
  lastGroupId: string | null;
}

export interface BigGroupInput {
  name: string;
  color: number;
  countsTowardDailyLimit: boolean;
}

export interface GroupInput {
  name: string;
  icon: string;
  bigGroupId: string;
}

export interface SpendingByGroup {
  total: number;
  adjustmentTotal: number;
  ungroupedTotal: number;
  bigGroups: {
    id: string;
    name: string;
    color: number;
    total: number;
    groups: { id: string; name: string; icon: string; total: number }[];
  }[];
}

export interface AdjustBalanceResult {
  previousBalance: number;
  newBalance: number;
  difference: number;
}
