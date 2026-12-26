using Persistence.Data;

namespace API
{
    /// <summary>
    /// Marks an existing account as admin from configuration (key Admin:Username), only when it owns no wallets:
    /// an admin account holds no money data. No value ships in the repo.
    /// </summary>
    public static class AdminBootstrap
    {
        public static bool Apply(ApplicationDbContext db, string? username)
        {
            if (string.IsNullOrWhiteSpace(username))
            {
                return false;
            }

            var user = db.Users.FirstOrDefault(u => u.Username == username);
            if (user is null || user.IsAdmin || db.Wallets.Any(w => w.UserId == user.Id))
            {
                return false;
            }

            user.IsAdmin = true;
            db.SaveChanges();
            return true;
        }
    }
}
