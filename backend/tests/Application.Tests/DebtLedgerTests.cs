using Application.Common.Exceptions;
using Application.Features.Transactions;
using Application.Features.Transactions.QuickDeduct;
using Application.Features.Transactions.UpdateTransaction;

namespace Application.Tests;

public class DebtLedgerTests
{
    private const decimal Total = 100000m;
    private const decimal Debt = 60000m;

    // mode, expected wallet delta, expected partner delta for Total=100000, Debt=60000
    public static TheoryData<PayerMode, decimal, decimal> Modes => new()
    {
        { PayerMode.ToiTra, -100000m, 60000m },
        { PayerMode.PartnerTra, 0m, -60000m },
    };

    [Theory]
    [MemberData(nameof(Modes))]
    public async Task CreateAppliesTableDeltas(PayerMode mode, decimal wallet, decimal partner)
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);

        await w.Create(mode, Total, Debt);

        Assert.Equal(wallet, w.WalletBalance());
        Assert.Equal(300000m + partner, w.PartnerBalance());
    }

    [Theory]
    [MemberData(nameof(Modes))]
    public async Task UpdateWithSameValuesChangesNothing(PayerMode mode, decimal wallet, decimal partner)
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);
        var id = await w.Create(mode, Total, Debt);

        await w.Update(id, mode, Total, Debt);

        Assert.Equal(wallet, w.WalletBalance());
        Assert.Equal(300000m + partner, w.PartnerBalance());
    }

    [Theory]
    [MemberData(nameof(Modes))]
    public async Task DeleteRestoresWalletAndPartner(PayerMode mode, decimal wallet, decimal partner)
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);
        var id = await w.Create(mode, Total, Debt);

        await w.Delete(id);

        Assert.Equal(0m, w.WalletBalance());
        Assert.Equal(300000m, w.PartnerBalance());
    }

    [Theory]
    [InlineData(PayerMode.PartnerTra, PayerMode.ToiTra)]
    [InlineData(PayerMode.ToiTra, PayerMode.PartnerTra)]
    public async Task ChangingModeOnUpdateEqualsCreatingTheNewMode(PayerMode from, PayerMode to)
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);
        var id = await w.Create(from, Total, Debt);

        await w.Update(id, to, 80000m, 50000m);

        using var fresh = new LedgerWorld(partnerBalance: 300000m);
        await fresh.Create(to, 80000m, 50000m);
        Assert.Equal(fresh.WalletBalance(), w.WalletBalance());
        Assert.Equal(fresh.PartnerBalance(), w.PartnerBalance());
    }

    [Fact]
    public async Task OldMode1RowWithPositiveAmountIsUndoneFromStoredValuesOnDelete()
    {
        using var w = new LedgerWorld(partnerBalance: -60000m);
        var id = await w.Seed(1, amount: Total, total: Total, debt: Debt, before: 0m, after: -60000m);
        Assert.Equal(Total, w.WalletBalance());

        await w.Delete(id);

        Assert.Equal(0m, w.WalletBalance());
        Assert.Equal(0m, w.PartnerBalance());
    }

    // Old row: saved before the rules changed, mode 1 with Amount = +Total and partner 0 -> -60000.
    private static Task<Guid> SeedOldRow(LedgerWorld w) =>
        w.Seed(1, amount: Total, total: Total, debt: Debt, before: 0m, after: -60000m);

    [Fact]
    public async Task EditingNoteDateOrSameValuesKeepsTheStoredAmountOfAnOldRow()
    {
        using var w = new LedgerWorld(partnerBalance: -60000m);
        var id = await SeedOldRow(w);

        await w.Update(id, PayerMode.PartnerTra, Total, Debt, note: "edited", date: DateTime.UtcNow);
        await w.Update(id, PayerMode.PartnerTra, Total, 10000m);

        Assert.Equal(Total, w.WalletBalance());
    }

    [Fact]
    public async Task ChangingOnlyThePartnerKeepsTheStoredAmountOfAnOldRow()
    {
        using var w = new LedgerWorld(partnerBalance: -60000m);
        var id = await SeedOldRow(w);

        await w.Update(id, PayerMode.PartnerTra, Total, Debt, partnerId: w.Partner2.Id);

        Assert.Equal(Total, w.WalletBalance());
        Assert.Equal(0m, w.PartnerBalance());
        Assert.Equal(1000m - Debt, w.PartnerBalance(w.Partner2.Id));
    }

    [Theory]
    // An old mode 1 row with a positive Amount put cash in, so a new total keeps it in the wallet.
    [InlineData(PayerMode.PartnerTra, 50000, 50000)]
    [InlineData(PayerMode.ToiTra, 100000, -100000)]
    public async Task ChangingTotalOrModeRecomputesTheAmountOfAnOldRow(PayerMode mode, int total, int expectedWallet)
    {
        using var w = new LedgerWorld(partnerBalance: -60000m);
        var id = await SeedOldRow(w);

        await w.Update(id, mode, total, Debt);

        Assert.Equal(expectedWallet, w.WalletBalance());
    }

    [Theory]
    [InlineData(PayerMode.ToiTra, 60000, -60000)]
    [InlineData(PayerMode.PartnerTra, -60000, 60000)]
    public async Task DeleteFallbackUsesDebtWhenBeforeAfterAreMissing(PayerMode mode, int balanceNow, int expectedChange)
    {
        using var w = new LedgerWorld(partnerBalance: balanceNow);
        var id = await w.Seed((int)mode, amount: 0m, total: Total, debt: Debt, before: null, after: null);

        await w.Delete(id);

        // Total=100000, DebtAmount=60000: mode 1 must roll back 60000, not 40000.
        Assert.Equal(balanceNow + expectedChange, w.PartnerBalance());
    }

    [Fact]
    public async Task UpdateFallbackUsesDebtWhenBeforeAfterAreMissing()
    {
        using var w = new LedgerWorld(partnerBalance: -60000m);
        var id = await w.Seed(1, amount: 0m, total: Total, debt: Debt, before: null, after: null);

        await w.Update(id, PayerMode.PartnerTra, Total, 10000m);

        Assert.Equal(-10000m, w.PartnerBalance());
    }

    [Fact]
    public async Task PartialRepaymentLeavesRemainingDebtAndNoWalletChange()
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);

        await w.Create(PayerMode.PartnerTra, 200000m, 200000m);

        Assert.Equal(100000m, w.PartnerBalance());
        Assert.Equal(0m, w.WalletBalance());
    }

    [Fact]
    public async Task OtherUserCannotUpdateOrDeleteAndNothingChanges()
    {
        using var w = new LedgerWorld(partnerBalance: 0m);
        var id = await w.Create(PayerMode.PartnerTra, Total, Debt);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            w.Update(id, PayerMode.ToiTra, 1m, 1m, userId: w.Other.Id, partnerId: w.OtherPartner.Id));
        await Assert.ThrowsAsync<NotFoundException>(() => w.Delete(id, userId: w.Other.Id));

        Assert.Equal(0m, w.WalletBalance());
        Assert.Equal(-Debt, w.PartnerBalance());
        Assert.Equal(0m, w.PartnerBalance(w.OtherPartner.Id));
    }

    [Fact]
    public async Task ChangingPartnerWithSameAmountsMovesTheDebtAndKeepsTheWallet()
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);
        var id = await w.Create(PayerMode.ToiTra, Total, Debt);

        await w.Update(id, PayerMode.ToiTra, Total, Debt, partnerId: w.Partner2.Id);

        Assert.Equal(300000m, w.PartnerBalance());
        Assert.Equal(1000m + Debt, w.PartnerBalance(w.Partner2.Id));
        Assert.Equal(-Total, w.WalletBalance());
        Assert.Equal(w.Partner2.Id, w.Db.Transactions.Single().PartnerId);
    }

    [Fact]
    public async Task ChangingPartnerWithNewAmountsEndsWithCorrectBalances()
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);
        var id = await w.Create(PayerMode.ToiTra, Total, Debt);

        await w.Update(id, PayerMode.PartnerTra, 50000m, 20000m, partnerId: w.Partner2.Id);

        Assert.Equal(300000m, w.PartnerBalance());
        Assert.Equal(1000m - 20000m, w.PartnerBalance(w.Partner2.Id));
        Assert.Equal(0m, w.WalletBalance());
    }

    [Fact]
    public async Task UpdateRejectsAnotherUsersPartner()
    {
        using var w = new LedgerWorld(partnerBalance: 0m);
        var id = await w.Create(PayerMode.ToiTra, Total, Debt);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            w.Update(id, PayerMode.PartnerTra, Total, Debt, partnerId: w.OtherPartner.Id));
    }

    // ---- monthly stats ----

    [Fact]
    public async Task Mode1RepaymentCountsAsDebtDecreaseNotIncomeOrExpense()
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);
        await w.Create(PayerMode.PartnerTra, 200000m, 200000m);

        var s = await w.Stats();

        Assert.Equal(0m, s.Income);
        Assert.Equal(200000m, s.DebtDecrease);
        Assert.Equal(0m, s.Expense);
        Assert.Equal(0m, s.DebtIncrease);
    }

    [Fact]
    public async Task OldMode1RowWithPositiveAmountIsNeverIncome()
    {
        using var w = new LedgerWorld(partnerBalance: 100000m);
        await w.Seed(1, amount: 200000m, total: 200000m, debt: 200000m, before: 300000m, after: 100000m);

        var s = await w.Stats();

        Assert.Equal(0m, s.Income);
        Assert.Equal(200000m, s.DebtDecrease);
    }

    [Fact]
    public async Task WalletTransfersAreNeitherExpenseNorIncome()
    {
        using var w = new LedgerWorld();
        w.Db.Transactions.AddRange(
            new Domain.Entities.Transaction { WalletId = w.Wallet.Id, Amount = -50000m, Note = "Transfer to w2" },
            new Domain.Entities.Transaction { WalletId = w.Wallet.Id, Amount = 50000m, Note = "Transfer from w2" },
            new Domain.Entities.Transaction { WalletId = w.Wallet.Id, Amount = -30000m, Note = "lunch" },
            new Domain.Entities.Transaction { WalletId = w.Wallet.Id, Amount = 80000m, Note = "salary" });
        await w.Db.SaveChangesAsync();

        var s = await w.Stats();

        Assert.Equal(30000m, s.Expense);
        Assert.Equal(80000m, s.Income);
    }

    [Fact]
    public async Task MonthsFollowVietnamLocalTime()
    {
        using var w = new LedgerWorld();
        var nowLocal = DateTime.UtcNow.AddHours(7);
        var monthStartUtc = new DateTime(nowLocal.Year, nowLocal.Month, 1, 0, 0, 0, DateTimeKind.Utc).AddHours(-7);
        w.Db.Transactions.AddRange(
            // 00:30 local on the 1st is still the previous UTC day, but belongs to this month.
            new Domain.Entities.Transaction { WalletId = w.Wallet.Id, Amount = -40000m, TransactionDate = monthStartUtc.AddMinutes(30) },
            // 23:30 local on the last day of last month.
            new Domain.Entities.Transaction { WalletId = w.Wallet.Id, Amount = -70000m, TransactionDate = monthStartUtc.AddMinutes(-30) });
        await w.Db.SaveChangesAsync();

        var s = await w.Stats();

        Assert.Equal(40000m, s.Expense);
        Assert.Equal(nowLocal.ToString("yyyy-MM"), s.Month);
    }

    [Fact]
    public async Task ToiTraIsExpenseAndRaisesDebtIncrease()
    {
        using var w = new LedgerWorld(partnerBalance: 0m);
        await w.Create(PayerMode.ToiTra, Total, Debt);

        var s = await w.Stats();

        Assert.Equal(Total, s.Expense);
        Assert.Equal(Debt, s.DebtIncrease);
        Assert.Equal(0m, s.Income);
        Assert.Equal(0m, s.DebtDecrease);
    }

    [Theory]
    [InlineData(100000, 100000)] // owed 100000, repays 200000: only the owed part counts
    [InlineData(0, 0)]           // nothing was owed
    [InlineData(-50000, 0)]      // the user already owed them
    public async Task RepayingMoreThanOwedCountsOnlyTheOwedPart(int balance, int expectedDecrease)
    {
        using var w = new LedgerWorld(partnerBalance: balance);
        await w.Create(PayerMode.PartnerTra, 200000m, 200000m);

        var s = await w.Stats();

        Assert.Equal(expectedDecrease, s.DebtDecrease);
        Assert.Equal(0m, s.Income);
    }

    [Fact]
    public async Task StatsExcludeAnotherUsersData()
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);
        await w.Create(PayerMode.PartnerTra, 200000m, 200000m);
        await w.Create(PayerMode.ToiTra, 70000m, 0m, userId: w.Other.Id);

        var mine = await w.Stats();
        var theirs = await w.Stats(w.Other.Id);

        Assert.Equal(200000m, mine.DebtDecrease);
        Assert.Equal(0m, mine.Expense);
        Assert.Equal(70000m, theirs.Expense);
        Assert.Equal(0m, theirs.DebtDecrease);
    }

    // ---- validators ----

    [Fact]
    public async Task QuickDeductValidatorRejectsModeTwoAndUnknownModes()
    {
        using var w = new LedgerWorld();
        var validator = new QuickDeductValidator(w.Db);

        QuickDeductCommand Cmd(PayerMode mode, Guid? partner) => new()
        {
            UserId = w.User.Id, WalletId = w.Wallet.Id, PartnerId = partner,
            PayerMode = mode, Total = Total, DebtAmount = partner.HasValue ? Debt : null,
        };

        Assert.False((await validator.ValidateAsync(Cmd((PayerMode)2, w.Partner.Id))).IsValid);
        Assert.False((await validator.ValidateAsync(Cmd((PayerMode)7, w.Partner.Id))).IsValid);
        Assert.True((await validator.ValidateAsync(Cmd(PayerMode.PartnerTra, w.Partner.Id))).IsValid);
        Assert.True((await validator.ValidateAsync(Cmd(PayerMode.ToiTra, null))).IsValid);
    }

    [Fact]
    public void UpdateValidatorRejectsModeTwoAndUnknownModes()
    {
        var validator = new UpdateTransactionValidator();

        UpdateTransactionCommand Cmd(PayerMode mode) => new()
        {
            Id = Guid.NewGuid(), UserId = Guid.NewGuid(), PartnerId = Guid.NewGuid(),
            PayerMode = mode, Total = Total, DebtAmount = Debt,
        };

        Assert.False(validator.Validate(Cmd((PayerMode)2)).IsValid);
        Assert.False(validator.Validate(Cmd((PayerMode)7)).IsValid);
        Assert.True(validator.Validate(Cmd(PayerMode.PartnerTra)).IsValid);
        Assert.True(validator.Validate(Cmd(PayerMode.ToiTra)).IsValid);
    }

    [Fact]
    public async Task RepaymentFromPartnerAddsTheTotalToTheWalletAndLowersTheDebt()
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);

        await w.Create(PayerMode.PartnerTra, Total, Total, isRepayment: true);

        Assert.Equal(Total, w.WalletBalance());
        Assert.Equal(200000m, w.PartnerBalance());
    }

    [Fact]
    public async Task PartnerPayingABillStillLeavesTheWalletUnchanged()
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);

        await w.Create(PayerMode.PartnerTra, Total, Debt);

        Assert.Equal(0m, w.WalletBalance());
    }

    [Fact]
    public async Task RepaymentFlagIsIgnoredWhenTheUserPays()
    {
        using var w = new LedgerWorld(partnerBalance: -300000m);

        await w.Create(PayerMode.ToiTra, Total, Total, isRepayment: true);

        Assert.Equal(-Total, w.WalletBalance());
        Assert.Equal(-200000m, w.PartnerBalance());
    }

    [Fact]
    public async Task EditingARepaymentKeepsTheCashInTheWallet()
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);
        var id = await w.Create(PayerMode.PartnerTra, Total, Total, isRepayment: true);

        await w.Update(id, PayerMode.PartnerTra, Total, Total, note: "edited");
        Assert.Equal(Total, w.WalletBalance());

        await w.Update(id, PayerMode.PartnerTra, 80000m, 80000m);
        Assert.Equal(80000m, w.WalletBalance());
        Assert.Equal(220000m, w.PartnerBalance());

        await w.Update(id, PayerMode.ToiTra, 80000m, 80000m);
        Assert.Equal(-80000m, w.WalletBalance());
    }

    [Fact]
    public async Task DeletingARepaymentRestoresWalletAndDebt()
    {
        using var w = new LedgerWorld(partnerBalance: 300000m);
        var id = await w.Create(PayerMode.PartnerTra, Total, Total, isRepayment: true);

        await w.Delete(id);

        Assert.Equal(0m, w.WalletBalance());
        Assert.Equal(300000m, w.PartnerBalance());
    }
}
