import type { DebtPartner } from "../types/debtPartner";

export interface DebtSummary {
  /** Total the partners owe me (positive balances). */
  theyOwe: number;
  /** Total I owe the partners (negative balances, as a positive number). */
  iOwe: number;
  /** Partners with an open debt, largest first. */
  open: DebtPartner[];
}

/** Home-screen debt totals, shared by the desktop and mobile dashboards. */
export const summarizeDebts = (partners: DebtPartner[]): DebtSummary => {
  const open = partners
    .filter((p) => p.balance !== 0)
    .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
  return {
    theyOwe: open.filter((p) => p.balance > 0).reduce((sum, p) => sum + p.balance, 0),
    iOwe: open.filter((p) => p.balance < 0).reduce((sum, p) => sum - p.balance, 0),
    open,
  };
};
