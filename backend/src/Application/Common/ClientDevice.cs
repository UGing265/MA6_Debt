namespace Application.Common
{
    /// <summary>Coarse device kind from a User-Agent. Only the kind is stored, never the header.</summary>
    public static class ClientDevice
    {
        public static string FromUserAgent(string? userAgent)
        {
            if (string.IsNullOrEmpty(userAgent))
            {
                return "desktop";
            }

            if (userAgent.Contains("iPad", StringComparison.OrdinalIgnoreCase) || userAgent.Contains("Tablet", StringComparison.OrdinalIgnoreCase))
            {
                return "tablet";
            }

            return userAgent.Contains("Mobi", StringComparison.OrdinalIgnoreCase)
                   || userAgent.Contains("Android", StringComparison.OrdinalIgnoreCase)
                   || userAgent.Contains("iPhone", StringComparison.OrdinalIgnoreCase)
                ? "mobile"
                : "desktop";
        }
    }
}
