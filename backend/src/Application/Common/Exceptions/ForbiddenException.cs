namespace Application.Common.Exceptions
{
    /// <summary>The caller is signed in but may not do this (HTTP 403).</summary>
    public class ForbiddenException : Exception
    {
        public ForbiddenException(string message) : base(message)
        {
        }
    }
}
