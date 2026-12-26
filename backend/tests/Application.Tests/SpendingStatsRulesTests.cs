using Application.Features.Transactions;
using Application.Features.SpendingGroups.GetSpendingGroups;
using Application.Features.Transactions.CashAdjustment;
using Application.Features.Transactions.GetDailySpendingLimit;
using Application.Features.Transactions.GetSpendingByGroup;
using Application.Features.Transactions.SetBalanceAdjustment;
using Application.Features.Wallets.AdjustBalance;
using Application.Common.Exceptions;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Application.Tests;

public class SpendingStatsRulesTests
{
    private static Transaction Row(LedgerWorld w, decimal amount, DateTime? date = null, Guid? group = null, bool adjustment = false, string? note = null) => new()
    {
        WalletId = w.Wallet.Id, Amount = amount, SpendingGroupId = group, IsBalanceAdjustment = adjustment, Note = note,
        TransactionDate = date ?? DateTime.UtcNow,
    };

    [Fact]
    public async Task Balance_adjustment_is_neither_spending_nor_income_but_stays_in_the_wallet()
    {
        using var w = new LedgerWorld();
        w.Db.Transactions.AddRange(Row(w, -100_000m), Row(w, 500_000m), Row(w, -40_000m, adjustment: true), Row(w, 25_000m, adjustment: true));
        await w.Db.SaveChangesAsync();

        var stats = await w.Stats();

        Assert.Equal(100_000m, stats.Expense);
        Assert.Equal(500_000m, stats.Income);
        Assert.Equal(385_000m, w.WalletBalance());
    }

    [Fact]
    public async Task Daily_limit_skips_adjustments_and_groups_outside_the_limit_but_counts_ungrouped()
    {
        using var w = new LedgerWorld();
        var groups = await new GetSpendingGroupsQueryHandler(w.Db)
            .Handle(new GetSpendingGroupsQuery { UserId = w.User.Id }, CancellationToken.None);
        var counted = groups.BigGroups[0].Groups[0].Id;   // Sinh hoạt counts
        var notCounted = groups.BigGroups[1].Groups[0].Id; // Nhà ở does not
        w.Db.Users.Single(u => u.Id == w.User.Id).DailySpendingLimitEnabled = true;
        w.Db.Users.Single(u => u.Id == w.User.Id).DailySpendingLimitAmount = 200_000m;
        w.Db.Transactions.AddRange(
            Row(w, -10_000m, group: counted), Row(w, -20_000m), Row(w, -500_000m, group: notCounted), Row(w, -70_000m, adjustment: true));
        await w.Db.SaveChangesAsync();

        var dto = await new GetDailySpendingLimitQueryHandler(w.Db)
            .Handle(new GetDailySpendingLimitQuery { UserId = w.User.Id }, CancellationToken.None);

        Assert.Equal(30_000m, dto.SpentAmount);
    }

    [Fact]
    public async Task Daily_limit_matches_the_transfer_note_case_sensitively_as_before()
    {
        using var w = new LedgerWorld();
        w.Db.Transactions.AddRange(
            Row(w, -10_000m, note: "Transfer to Bank"), Row(w, -20_000m, note: "transfer to bank"), Row(w, -5_000m, note: "Transfer from Cash"));
        await w.Db.SaveChangesAsync();

        var dto = await new GetDailySpendingLimitQueryHandler(w.Db)
            .Handle(new GetDailySpendingLimitQuery { UserId = w.User.Id }, CancellationToken.None);

        Assert.Equal(25_000m, dto.SpentAmount);
    }

    [Fact]
    public async Task By_group_uses_utc_plus_7_month_edges_and_reports_adjustments_apart()
    {
        using var w = new LedgerWorld();
        var g = (await new GetSpendingGroupsQueryHandler(w.Db)
            .Handle(new GetSpendingGroupsQuery { UserId = w.User.Id }, CancellationToken.None)).BigGroups[0].Groups[0].Id;
        w.Db.Transactions.AddRange(
            Row(w, -1_000m, new DateTime(2026, 11, 30, 16, 59, 59, DateTimeKind.Utc), g), // Nov 30 23:59:59 local
            Row(w, -2_000m, new DateTime(2026, 11, 30, 17, 0, 0, DateTimeKind.Utc), g),   // Dec 1 00:00 local
            Row(w, -4_000m, new DateTime(2026, 12, 31, 16, 59, 59, DateTimeKind.Utc)),    // Dec 31 23:59:59 local
            Row(w, -8_000m, new DateTime(2026, 12, 31, 17, 0, 0, DateTimeKind.Utc), g),   // Jan 1 local
            Row(w, -16_000m, new DateTime(2026, 12, 10, 0, 0, 0, DateTimeKind.Utc), adjustment: true));
        await w.Db.SaveChangesAsync();

        var dto = await new GetSpendingByGroupQueryHandler(w.Db)
            .Handle(new GetSpendingByGroupQuery { UserId = w.User.Id, Month = "2026-12" }, CancellationToken.None);

        Assert.Equal(6_000m, dto.Total);
        Assert.Equal(4_000m, dto.UngroupedTotal);
        Assert.Equal(16_000m, dto.AdjustmentTotal);
        Assert.Equal(2_000m, dto.BigGroups[0].Total);
        Assert.Equal(2_000m, dto.BigGroups[0].Groups[0].Total);
    }

    [Fact]
    public async Task Set_adjustment_flag_keeps_balances_and_rejects_partner_rows_and_other_users()
    {
        using var w = new LedgerWorld(300_000m);
        var plain = Row(w, -50_000m);
        w.Db.Transactions.Add(plain);
        await w.Db.SaveChangesAsync();
        var partnerRow = await w.Create(PayerMode.ToiTra, 100_000m, 60_000m);
        var wallet = w.WalletBalance();
        var partner = w.PartnerBalance();

        var dto = await new SetBalanceAdjustmentCommandHandler(w.Db).Handle(
            new SetBalanceAdjustmentCommand { UserId = w.User.Id, Id = plain.Id, IsBalanceAdjustment = true }, CancellationToken.None);

        Assert.True(dto.IsBalanceAdjustment);
        Assert.Equal(wallet, w.WalletBalance());
        Assert.Equal(partner, w.PartnerBalance());
        await Assert.ThrowsAsync<InvalidOperationException>(() => new SetBalanceAdjustmentCommandHandler(w.Db).Handle(
            new SetBalanceAdjustmentCommand { UserId = w.User.Id, Id = partnerRow, IsBalanceAdjustment = true }, CancellationToken.None));
        await Assert.ThrowsAsync<NotFoundException>(() => new SetBalanceAdjustmentCommandHandler(w.Db).Handle(
            new SetBalanceAdjustmentCommand { UserId = w.Other.Id, Id = plain.Id, IsBalanceAdjustment = true }, CancellationToken.None));
    }

    [Fact]
    public async Task Adjust_balance_adds_one_flagged_row_with_the_difference()
    {
        using var w = new LedgerWorld();
        w.Db.Transactions.Add(Row(w, 100_000m));
        await w.Db.SaveChangesAsync();

        var res = await new AdjustBalanceCommandHandler(w.Db).Handle(
            new AdjustBalanceCommand { UserId = w.User.Id, Id = w.Wallet.Id, ActualBalance = 70_000m }, CancellationToken.None);

        Assert.Equal((100_000m, 70_000m, -30_000m), (res.PreviousBalance, res.NewBalance, res.Difference));
        Assert.Equal(70_000m, w.WalletBalance());
        Assert.Single(w.Db.Transactions, t => t.IsBalanceAdjustment && t.Amount == -30_000m);
        Assert.Equal(0m, (await w.Stats()).Expense);
    }

    [Fact]
    public async Task Adjust_balance_with_no_difference_adds_no_row_and_other_users_wallet_is_rejected()
    {
        using var w = new LedgerWorld();
        w.Db.Transactions.Add(Row(w, 100_000m));
        await w.Db.SaveChangesAsync();

        await new AdjustBalanceCommandHandler(w.Db).Handle(
            new AdjustBalanceCommand { UserId = w.User.Id, Id = w.Wallet.Id, ActualBalance = 100_000m }, CancellationToken.None);

        Assert.Single(w.Db.Transactions);
        await Assert.ThrowsAsync<NotFoundException>(() => new AdjustBalanceCommandHandler(w.Db).Handle(
            new AdjustBalanceCommand { UserId = w.Other.Id, Id = w.Wallet.Id, ActualBalance = 1m }, CancellationToken.None));
    }
}
