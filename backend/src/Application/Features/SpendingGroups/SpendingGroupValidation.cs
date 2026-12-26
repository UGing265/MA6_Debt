using FluentValidation;

namespace Application.Features.SpendingGroups
{
    /// <summary>Field rules shared by the create and update validators.</summary>
    public static class SpendingGroupValidation
    {
        public const int MaxNameLength = 40;
        public const int ColorCount = 6;

        public static IRuleBuilderOptions<T, string> ValidName<T>(this IRuleBuilder<T, string> rule) =>
            rule.NotEmpty().Must(n => n.Trim().Length <= MaxNameLength).WithMessage($"Name cannot exceed {MaxNameLength} characters");

        public static IRuleBuilderOptions<T, int> ValidColor<T>(this IRuleBuilder<T, int> rule) =>
            rule.InclusiveBetween(0, ColorCount - 1).WithMessage("Color must be between 0 and 5");

        /// <summary>An icon key is a short lowercase word. The web app owns the list of glyphs.</summary>
        public static IRuleBuilderOptions<T, string> ValidIcon<T>(this IRuleBuilder<T, string> rule) =>
            rule.Matches("^[a-z]{2,20}$").WithMessage("Icon must be a short lowercase key");
    }
}
