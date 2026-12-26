using Application.Common.Interfaces;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Persistence.Data
{
    public class ApplicationDbContext : DbContext, IApplicationDbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Wallet> Wallets { get; set; }
        public DbSet<DebtPartner> DebtPartners { get; set; }
        public DbSet<Transaction> Transactions { get; set; }
        public DbSet<Transfer> Transfers { get; set; }
        public DbSet<RefreshToken> RefreshTokens { get; set; }
        public DbSet<PasswordResetToken> PasswordResetTokens { get; set; }
        public DbSet<PushSubscription> PushSubscriptions { get; set; }
        public DbSet<SpendingBigGroup> SpendingBigGroups { get; set; }
        public DbSet<SpendingGroup> SpendingGroups { get; set; }
        public DbSet<ActivityLog> ActivityLogs { get; set; }

        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        {
            base.OnConfiguring(optionsBuilder);
            optionsBuilder
                .UseSnakeCaseNamingConvention()
                .ConfigureWarnings(w =>
                    w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.RelationalEventId.PendingModelChangesWarning));
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>()
                .HasMany(u => u.Wallets)
                .WithOne(w => w.User)
                .HasForeignKey(w => w.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<User>()
                .HasMany(u => u.DebtPartners)
                .WithOne(dp => dp.User)
                .HasForeignKey(dp => dp.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<User>()
                .HasMany(u => u.PushSubscriptions)
                .WithOne(ps => ps.User)
                .HasForeignKey(ps => ps.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Wallet>()
                .HasMany(w => w.ChildWallets)
                .WithOne(w => w.ParentWallet)
                .HasForeignKey(w => w.ParentWalletId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Wallet>()
                .HasMany(w => w.Transactions)
                .WithOne(t => t.Wallet)
                .HasForeignKey(t => t.WalletId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Transaction>()
                .HasOne(t => t.Partner)
                .WithMany(dp => dp.Transactions)
                .HasForeignKey(t => t.PartnerId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<Transfer>()
                .HasOne(t => t.FromWallet)
                .WithMany(w => w.SentTransfers)
                .HasForeignKey(t => t.FromWalletId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Transfer>()
                .HasOne(t => t.ToWallet)
                .WithMany(w => w.ReceivedTransfers)
                .HasForeignKey(t => t.ToWalletId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<RefreshToken>()
                .HasOne(rt => rt.User)
                .WithMany()
                .HasForeignKey(rt => rt.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<RefreshToken>()
                .HasIndex(rt => rt.TokenHash)
                .IsUnique();

            modelBuilder.Entity<RefreshToken>()
                .HasIndex(rt => rt.UserId);

            modelBuilder.Entity<RefreshToken>()
                .HasIndex(rt => rt.FamilyId);

            modelBuilder.Entity<PasswordResetToken>()
                .HasOne(prt => prt.User)
                .WithMany()
                .HasForeignKey(prt => prt.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<PasswordResetToken>()
                .HasIndex(prt => prt.Token)
                .IsUnique();

            modelBuilder.Entity<PasswordResetToken>()
                .HasIndex(prt => prt.UserId);

            modelBuilder.Entity<PushSubscription>()
                .HasIndex(ps => ps.Endpoint)
                .IsUnique();

            modelBuilder.Entity<PushSubscription>()
                .HasIndex(ps => ps.UserId);

            modelBuilder.Entity<PushSubscription>()
                .Property(ps => ps.Language)
                .HasMaxLength(2)
                .HasDefaultValue("vi");

            // Database defaults give existing users the reminder defaults.
            // The LastSentOn columns are concurrency tokens: they let two API instances claim a day safely.
            modelBuilder.Entity<User>(user =>
            {
                user.Property(u => u.LogReminderEnabled).HasDefaultValue(false);
                user.Property(u => u.LogReminderTime).HasDefaultValue(new TimeOnly(21, 0));
                user.Property(u => u.LogReminderLastSentOn).IsConcurrencyToken();
                user.Property(u => u.DebtReminderEnabled).HasDefaultValue(false);
                user.Property(u => u.DebtReminderDay).HasDefaultValue(DayOfWeek.Sunday);
                user.Property(u => u.DebtReminderTime).HasDefaultValue(new TimeOnly(9, 0));
                user.Property(u => u.DebtReminderLastSentOn).IsConcurrencyToken();
            });

            modelBuilder.Entity<User>(user =>
            {
                user.Property(u => u.IsAdmin).HasDefaultValue(false);
                user.Property(u => u.LastSeenPage).HasMaxLength(20);
                user.Property(u => u.LastSeenDevice).HasMaxLength(20);
            });

            modelBuilder.Entity<Transaction>(tx =>
            {
                tx.Property(t => t.IsBalanceAdjustment).HasDefaultValue(false);
                tx.HasOne(t => t.SpendingGroup)
                    .WithMany()
                    .HasForeignKey(t => t.SpendingGroupId)
                    .OnDelete(DeleteBehavior.SetNull);
            });

            modelBuilder.Entity<SpendingBigGroup>(big =>
            {
                big.Property(b => b.Name).HasMaxLength(40);
                big.HasOne(b => b.User).WithMany().HasForeignKey(b => b.UserId).OnDelete(DeleteBehavior.Cascade);
                big.HasIndex(b => new { b.UserId, b.Name }).IsUnique();
            });

            modelBuilder.Entity<SpendingGroup>(group =>
            {
                group.Property(g => g.Name).HasMaxLength(40);
                group.Property(g => g.Icon).HasMaxLength(20);
                group.HasOne(g => g.User).WithMany().HasForeignKey(g => g.UserId).OnDelete(DeleteBehavior.Cascade);
                group.HasOne(g => g.BigGroup).WithMany(b => b.Groups).HasForeignKey(g => g.BigGroupId).OnDelete(DeleteBehavior.Cascade);
                group.HasIndex(g => new { g.UserId, g.Name }).IsUnique();
            });

            modelBuilder.Entity<ActivityLog>(log =>
            {
                log.Property(l => l.Type).HasConversion<string>().HasMaxLength(20);
                log.Property(l => l.Device).HasMaxLength(20);
                log.Property(l => l.Page).HasMaxLength(20);
                log.HasOne(l => l.User).WithMany().HasForeignKey(l => l.UserId).OnDelete(DeleteBehavior.Cascade);
                log.HasIndex(l => l.CreatedAt);
                log.HasIndex(l => new { l.UserId, l.CreatedAt });
            });

            modelBuilder.Entity<DebtPartner>().HasQueryFilter(dp => !dp.IsDeleted);
        }
    }
}

