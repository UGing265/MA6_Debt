using Application.Features.Transactions;
using Application.Features.Transactions.DeleteTransaction;
using Application.Features.Transactions.GetMonthlyStats;
using Application.Features.Transactions.QuickDeduct;
using Application.Features.Transactions.UpdateTransaction;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Persistence.Data;

namespace Application.Tests;

/// <summary>Two users, each with one wallet and one partner, on a real EF context (InMemory provider).</summary>
internal sealed class LedgerWorld : IDisposable
{
    public ApplicationDbContext Db { get; } = new(
        new DbContextOptionsBuilder<ApplicationDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);

    public User User { get; } = new() { Username = "u1", PasswordHash = "x" };
    public User Other { get; } = new() { Username = "u2", PasswordHash = "x" };
    public Wallet Wallet { get; }
    public Wallet OtherWallet { get; }
    public DebtPartner Partner { get; }
    public DebtPartner OtherPartner { get; }
    public DebtPartner Partner2 { get; }

    public LedgerWorld(decimal partnerBalance = 0m)
    {
        Wallet = new Wallet { UserId = User.Id, Name = "w1" };
        OtherWallet = new Wallet { UserId = Other.Id, Name = "w2" };
        Partner = new DebtPartner { UserId = User.Id, Name = "p1", Balance = partnerBalance };
        OtherPartner = new DebtPartner { UserId = Other.Id, Name = "p2" };
        Partner2 = new DebtPartner { UserId = User.Id, Name = "p1b", Balance = 1000m };
        Db.Users.AddRange(User, Other);
        Db.Wallets.AddRange(Wallet, OtherWallet);
        Db.DebtPartners.AddRange(Partner, OtherPartner, Partner2);
        Db.SaveChanges();
    }

    public decimal WalletBalance(Guid? walletId = null) =>
        Db.Transactions.AsNoTracking().Where(t => t.WalletId == (walletId ?? Wallet.Id)).Sum(t => t.Amount);

    public decimal PartnerBalance(Guid? partnerId = null) =>
        Db.DebtPartners.AsNoTracking().Single(p => p.Id == (partnerId ?? Partner.Id)).Balance;

    public async Task<Guid> Create(PayerMode mode, decimal total, decimal? debt, Guid? userId = null, bool isRepayment = false)
    {
        var user = userId ?? User.Id;
        var result = await new QuickDeductCommandHandler(Db).Handle(new QuickDeductCommand
        {
            UserId = user,
            WalletId = user == User.Id ? Wallet.Id : OtherWallet.Id,
            PartnerId = user == User.Id ? Partner.Id : OtherPartner.Id,
            PayerMode = mode,
            Total = total,
            DebtAmount = debt,
            IsRepayment = isRepayment,
        }, CancellationToken.None);
        return result.Transaction.Id;
    }

    public Task Update(Guid id, PayerMode mode, decimal total, decimal? debt, Guid? userId = null, Guid? partnerId = null,
        string? note = null, DateTime? date = null) =>
        new UpdateTransactionCommandHandler(Db).Handle(new UpdateTransactionCommand
        {
            Id = id,
            UserId = userId ?? User.Id,
            PartnerId = partnerId ?? Partner.Id,
            PayerMode = mode,
            Total = total,
            DebtAmount = debt,
            Note = note,
            TransactionDate = date,
        }, CancellationToken.None);

    public Task Delete(Guid id, Guid? userId = null) =>
        new DeleteTransactionCommandHandler(Db).Handle(
            new DeleteTransactionCommand { Id = id, UserId = userId ?? User.Id }, CancellationToken.None);

    /// <summary>Seeds a row as an older release would have stored it.</summary>
    public async Task<Guid> Seed(int mode, decimal amount, decimal total, decimal? debt, decimal? before, decimal? after)
    {
        var t = new Transaction
        {
            WalletId = Wallet.Id,
            PartnerId = Partner.Id,
            Amount = amount,
            PayerMode = mode,
            TotalAmount = total,
            DebtAmount = debt,
            PartnerBalanceBefore = before,
            PartnerBalanceAfter = after,
            TransactionDate = DateTime.UtcNow,
        };
        Db.Transactions.Add(t);
        await Db.SaveChangesAsync();
        return t.Id;
    }

    public async Task<MonthlyStatsDto> Stats(Guid? userId = null) =>
        (await new GetMonthlyStatsQueryHandler(Db).Handle(
            new GetMonthlyStatsQuery { UserId = userId ?? User.Id, Months = 1 }, CancellationToken.None)).Single();

    public void Dispose() => Db.Dispose();
}
