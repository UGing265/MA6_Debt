namespace Application.Features.Transactions
{
    /// <summary>
    /// Data transfer object for transaction responses.
    /// </summary>
    public class TransactionDto
    {
        public Guid Id { get; set; }
        public Guid WalletId { get; set; }
        public string? WalletName { get; set; }
        public string? ParentWalletName { get; set; }
        public Guid? PartnerId { get; set; }
        public string? PartnerName { get; set; }
        public decimal Amount { get; set; }
        public string? Note { get; set; }
        public DateTime TransactionDate { get; set; }
        public DateTime CreatedAt { get; set; }

        public bool IsLocked { get; set; }

        // Spending group. Name, icon and color (big group palette index) are filled from the group.
        public Guid? SpendingGroupId { get; set; }
        public string? SpendingGroupName { get; set; }
        public string? SpendingGroupIcon { get; set; }
        public int? SpendingGroupColor { get; set; }
        public bool IsBalanceAdjustment { get; set; }
         
        // US-03 specific fields for auditability
        public PayerMode? PayerMode { get; set; }
        public decimal? TotalAmount { get; set; }
        public decimal? DebtAmount { get; set; }

        // Transfer fields
        public Guid? TransferId { get; set; }
        public Guid? TransferFromWalletId { get; set; }
        public Guid? TransferToWalletId { get; set; }
        public string? TransferFromWalletName { get; set; }
        public string? TransferToWalletName { get; set; }
        public TransferDirection? TransferDirection { get; set; }
    }
    
    /// <summary>
    /// Payer mode for hybrid debt-tagging logic (US-03.3).
    /// </summary>
    public enum PayerMode
    {
        /// <summary>
        /// User pays the bill (Toi tra).
        /// Wallet: -Total, Partner balance: +DebtAmount. Counts as expense.
        /// </summary>
        ToiTra = 0,
        
        /// <summary>
        /// Partner pays a bill or repays the user (Partner tra).
        /// Wallet: 0, Partner balance: -DebtAmount. Not expense, not income.
        /// </summary>
        PartnerTra = 1
    }

    public enum TransferDirection
    {
        Outgoing = 0,
        Incoming = 1
    }
}
