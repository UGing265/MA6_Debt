using Application.Features.Transactions.GetDailySpendingLimit;
using Application.Features.Transactions.GetMonthlyStats;
using Application.Features.Transactions.GetSpendingStats;
using Domain.Entities;

namespace Application.Tests;

/// <summary>Pins what the three stats handlers returned before spending groups existed. Rows without the new flags must keep these numbers.</summary>
public class StatsPinTests
{
    private static async Task<LedgerWorld> SeedAsync()
    {
        var w = new LedgerWorld();
        w.Db.Users.Single(u => u.Id == w.User.Id).DailySpendingLimitEnabled = true;
        w.Db.Users.Single(u => u.Id == w.User.Id).DailySpendingLimitAmount = 150_000m;
        var now = DateTime.UtcNow;
        Transaction Row(decimal amount, string? note = null, int? mode = null, Guid? wallet = null) => new()
        {
            WalletId = wallet ?? w.Wallet.Id, Amount = amount, Note = note, PayerMode = mode, TransactionDate = now,
        };
        w.Db.Transactions.AddRange(
            Row(-100_000m, "lunch", 0),
            Row(-50_000m, "Transfer to Bank"),
            Row(50_000m, "Transfer from Cash"),
            Row(300_000m, "salary"),
            Row(0m, "they paid", 1),
            Row(20_000m, "repaid", 1),
            Row(-999m, wallet: w.OtherWallet.Id));
        await w.Db.SaveChangesAsync();
        return w;
    }

    [Fact]
    public async Task DailyLimitSpentIgnoresTransfersAndOtherUsers()
    {
        using var w = await SeedAsync();
        var dto = await new GetDailySpendingLimitQueryHandler(w.Db)
            .Handle(new GetDailySpendingLimitQuery { UserId = w.User.Id }, CancellationToken.None);
        Assert.Equal(100_000m, dto.SpentAmount);
        Assert.Equal(50_000m, dto.RemainingAmount);
    }

    [Fact]
    public async Task SpendingStatsTodayIgnoresTransfers()
    {
        using var w = await SeedAsync();
        var days = await new GetSpendingStatsQueryHandler(w.Db)
            .Handle(new GetSpendingStatsQuery { UserId = w.User.Id, Period = "day", Limit = 3 }, CancellationToken.None);
        Assert.Equal(100_000m, days.Last().Amount);
        Assert.Equal(100_000m, days.Sum(d => d.Amount));
    }

    [Fact]
    public async Task MonthlyStatsExpenseAndIncomeAreUnchanged()
    {
        using var w = await SeedAsync();
        var stats = await w.Stats();
        Assert.Equal(100_000m, stats.Expense);
        Assert.Equal(300_000m, stats.Income);
    }
}
