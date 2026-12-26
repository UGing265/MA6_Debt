using System.Globalization;
using System.Text;
using Application.Common.Exceptions;
using Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Application.Features.Admin
{
    public static class AdminAccess
    {
        /// <summary>Reads is_admin from the database, so a demoted admin loses access with the next request.</summary>
        public static async Task EnsureAdminAsync(IApplicationDbContext db, Guid userId, CancellationToken ct)
        {
            var isAdmin = await db.Users.AsNoTracking().AnyAsync(u => u.Id == userId && u.IsAdmin, ct);
            if (!isAdmin)
            {
                throw new ForbiddenException("Admin access required.");
            }
        }

        /// <summary>Lowercase without accents, so "nguyen" finds "Nguyễn". Đ has no decomposition and is mapped by hand.</summary>
        public static string Fold(string? text)
        {
            if (string.IsNullOrEmpty(text))
            {
                return string.Empty;
            }

            var decomposed = text.ToLowerInvariant().Replace('đ', 'd').Normalize(NormalizationForm.FormD);
            var sb = new StringBuilder(decomposed.Length);
            foreach (var c in decomposed)
            {
                if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
                {
                    sb.Append(c);
                }
            }

            return sb.ToString().Normalize(NormalizationForm.FormC);
        }

        public static bool Matches(string? search, params string?[] fields)
        {
            var needle = Fold(search?.Trim());
            return needle.Length == 0 || fields.Any(f => Fold(f).Contains(needle));
        }
    }
}
