export type PartnerState = "theyOwe" | "iOwe" | "settled";

export function partnerState(balance: number): PartnerState {
  if (balance > 0) return "theyOwe";
  if (balance < 0) return "iOwe";
  return "settled";
}

export const stateTone = { theyOwe: "success", iOwe: "danger", settled: undefined } as const;
