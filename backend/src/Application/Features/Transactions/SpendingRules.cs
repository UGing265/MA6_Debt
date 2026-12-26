using Domain.Entities;

namespace Application.Features.Transactions
{
    /// <summary>
    /// The one definition of spending and income, shared by the daily limit, the spending chart,
    /// the monthly stats and the by-group stats. Balance adjustments are neither.
    /// </summary>
    public static class SpendingRules
    {
        public static bool IsOutgoingTransfer(Transaction t) =>
            t.Note != null && t.Note.StartsWith("Transfer to ", StringComparison.OrdinalIgnoreCase);

        /// <summary>Both legs of a wallet transfer, by the notes CreateTransferCommandHandler writes.</summary>
        public static bool IsTransferLeg(Transaction t) =>
            IsOutgoingTransfer(t)
            || (t.Note != null && t.Note.StartsWith("Transfer from ", StringComparison.OrdinalIgnoreCase));

        public static bool IsSpending(Transaction t) =>
            t.Amount < 0 && !IsOutgoingTransfer(t) && !t.IsBalanceAdjustment;

        /// <summary>Spending that was only excluded because it is a balance adjustment.</summary>
        public static bool IsAdjustmentSpending(Transaction t) =>
            t.Amount < 0 && !IsTransferLeg(t) && t.IsBalanceAdjustment;

        /// <summary>A partner paying or repaying is never income, including old PartnerTra rows with a positive amount.</summary>
        public static bool IsIncome(Transaction t) =>
            t.Amount > 0 && t.PayerMode != (int)PayerMode.PartnerTra && !t.IsBalanceAdjustment;

        /// <summary>A row a spending group may be attached to: money out of a wallet that is not a transfer.</summary>
        public static bool CanHaveGroup(Transaction t) => t.Amount < 0 && !IsTransferLeg(t);
    }
}
