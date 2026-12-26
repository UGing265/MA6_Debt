namespace API.Contracts.Presence
{
    public class PresenceRequest
    {
        /// <summary>One of home, quick, history, wallets, partners, transfers, profile, help, other.</summary>
        public string Page { get; set; } = "other";
    }
}
