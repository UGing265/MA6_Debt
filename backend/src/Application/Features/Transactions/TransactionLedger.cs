using Domain.Entities;

namespace Application.Features.Transactions
{
    /// <summary>
    /// Single source of truth for how a payer mode moves the wallet and the partner balance
    /// (positive partner balance = partner owes the user).
    /// </summary>
    internal static class TransactionLedger
    {
        /// <summary>PartnerTra only makes sense with a partner.</summary>
        public static bool RequiresPartner(PayerMode mode) => mode != PayerMode.ToiTra;

        /// <summary>
        /// Wallet change for a row. PartnerTra moves no money unless it is a repayment in cash:
        /// the partner hands the money back, so the wallet gains the total.
        /// </summary>
        public static decimal WalletDelta(PayerMode mode, decimal total, bool isRepayment = false) => mode switch
        {
            PayerMode.ToiTra => -total,
            PayerMode.PartnerTra => isRepayment ? total : 0m,
            _ => throw new InvalidOperationException($"Invalid PayerMode: {mode}")
        };

        public static decimal PartnerDelta(PayerMode mode, decimal? debtAmount)
        {
            var debt = debtAmount ?? 0m;
            return mode switch
            {
                PayerMode.ToiTra => debt,
                PayerMode.PartnerTra => -debt,
                _ => throw new InvalidOperationException($"Invalid PayerMode: {mode}")
            };
        }

        /// <summary>
        /// True when a saved PartnerTra row put money into the wallet (a repayment, or an older row
        /// saved with a positive amount), so edits keep that money in the wallet.
        /// </summary>
        public static bool ReceivedCash(Transaction transaction) =>
            transaction.PayerMode == (int)PayerMode.PartnerTra && transaction.Amount > 0;

        /// <summary>
        /// Partner delta that was applied when the transaction was saved. Prefers the stored
        /// before/after balances; recomputes from the mode only when they are missing.
        /// </summary>
        public static decimal OriginalPartnerDelta(Transaction transaction)
        {
            if (transaction.PartnerBalanceBefore.HasValue && transaction.PartnerBalanceAfter.HasValue)
            {
                return transaction.PartnerBalanceAfter.Value - transaction.PartnerBalanceBefore.Value;
            }

            if (!transaction.PayerMode.HasValue)
            {
                throw new InvalidOperationException("Cannot rollback partner balance: original partner delta is not derivable");
            }

            return PartnerDelta((PayerMode)transaction.PayerMode.Value, transaction.DebtAmount);
        }
    }
}
