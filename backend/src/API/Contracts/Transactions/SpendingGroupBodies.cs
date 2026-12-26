namespace API.Contracts.Transactions
{
    public class ChangeSpendingGroupRequest
    {
        /// <summary>Spending group to attach, or null to clear it.</summary>
        public Guid? SpendingGroupId { get; set; }
    }

    public class SetBalanceAdjustmentRequest
    {
        /// <summary>True marks the row as a balance adjustment, false clears the mark.</summary>
        public bool IsBalanceAdjustment { get; set; }
    }
}
