using Application.Common.Interfaces;
using Domain.Entities;
using Persistence.Data;

namespace API
{
    /// <summary>
    /// Creates one ready-to-use account for manual testing on a developer machine.
    /// The password is public in the source, so this must only ever be called in Development.
    /// It is an ordinary account: the app has no admin role.
    /// </summary>
    public static class DevelopmentTestAccount
    {
        public const string Username = "admin";
        public const string Password = "Admin123";

        /// <summary>Returns true when the account was created, false when it already existed.</summary>
        public static bool EnsureCreated(ApplicationDbContext db, IPasswordHasher passwordHasher)
        {
            if (db.Users.Any(u => u.Username == Username))
            {
                return false;
            }

            var user = new User
            {
                Username = Username,
                PasswordHash = passwordHasher.HashPassword(Password),
                Name = "Admin Test"
            };
            var parentWallet = new Wallet { User = user, Name = "Ví test" };
            var cashWallet = new Wallet { User = user, ParentWallet = parentWallet, Name = "Tiền mặt" };
            var bankWallet = new Wallet { User = user, ParentWallet = parentWallet, Name = "Ngân hàng" };
            user.DefaultWalletId = cashWallet.Id;

            db.AddRange(user, parentWallet, cashWallet, bankWallet);
            db.DebtPartners.Add(new DebtPartner { User = user, Name = "Đối tác test" });
            // A wallet balance is the sum of its transactions, so opening money is a transaction.
            db.Transactions.AddRange(
                new Transaction { Wallet = cashWallet, Amount = 1_000_000m, Note = "Số dư ban đầu" },
                new Transaction { Wallet = bankWallet, Amount = 5_000_000m, Note = "Số dư ban đầu" });
            db.SaveChanges();
            return true;
        }
    }
}
