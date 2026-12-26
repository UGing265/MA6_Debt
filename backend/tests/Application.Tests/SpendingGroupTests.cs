using Application.Common.Exceptions;
using Application.Features.SpendingGroups;
using Application.Features.SpendingGroups.CreateBigGroup;
using Application.Features.SpendingGroups.CreateSpendingGroup;
using Application.Features.SpendingGroups.GetSpendingGroups;
using Application.Features.SpendingGroups.UpdateBigGroup;
using Application.Features.SpendingGroups.UpdateSpendingGroup;
using Application.Features.Transactions;
using Application.Features.Transactions.ChangeSpendingGroup;
using Application.Features.Transactions.QuickDeduct;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Application.Tests;

public class SpendingGroupTests
{
    private static Task<SpendingGroupsDto> Read(LedgerWorld w, Guid? userId = null) =>
        new GetSpendingGroupsQueryHandler(w.Db).Handle(new GetSpendingGroupsQuery { UserId = userId ?? w.User.Id }, CancellationToken.None);

    private static Task<QuickDeductResponse> Spend(LedgerWorld w, Guid? groupId, Guid? userId = null, PayerMode mode = PayerMode.ToiTra, decimal total = 100_000m, decimal? debt = 60_000m)
    {
        var mine = (userId ?? w.User.Id) == w.User.Id;
        return new QuickDeductCommandHandler(w.Db).Handle(new QuickDeductCommand
        {
            UserId = userId ?? w.User.Id,
            WalletId = mine ? w.Wallet.Id : w.OtherWallet.Id,
            PartnerId = mine ? w.Partner.Id : w.OtherPartner.Id,
            PayerMode = mode, Total = total, DebtAmount = debt, SpendingGroupId = groupId,
        }, CancellationToken.None);
    }

    [Fact]
    public async Task New_user_gets_exactly_the_defaults_once()
    {
        using var w = new LedgerWorld();
        var dto = await Read(w);

        Assert.Equal(new[] { "Sinh hoạt", "Nhà ở", "Phát sinh", "Subscription" }, dto.BigGroups.Select(b => b.Name));
        Assert.Equal(new[] { true, false, false, false }, dto.BigGroups.Select(b => b.CountsTowardDailyLimit));
        Assert.Equal(new[] { 3, 4, 3, 3 }, dto.BigGroups.Select(b => b.Groups.Count));
        Assert.Equal(new[] { "Ăn uống", "Đi chợ", "Xăng xe" }, dto.BigGroups[0].Groups.Select(g => g.Name));
        Assert.Equal(4, dto.SuggestedGroupIds.Count);
    }

    [Fact]
    public async Task Second_read_adds_nothing_and_other_user_is_separate()
    {
        using var w = new LedgerWorld();
        await Read(w);
        await Read(w);
        Assert.Equal(4, w.Db.SpendingBigGroups.Count(b => b.UserId == w.User.Id));
        Assert.Equal(13, w.Db.SpendingGroups.Count(g => g.UserId == w.User.Id));
        Assert.Equal(0, w.Db.SpendingBigGroups.Count(b => b.UserId == w.Other.Id));
    }

    [Fact]
    public async Task Archived_or_renamed_defaults_are_not_recreated()
    {
        using var w = new LedgerWorld();
        var first = await Read(w);
        var big = first.BigGroups[1];
        await new UpdateBigGroupCommandHandler(w.Db).Handle(new UpdateBigGroupCommand
        {
            UserId = w.User.Id, Id = big.Id, Name = "Renamed", Color = 1, IsArchived = true,
        }, CancellationToken.None);

        var again = await Read(w);

        Assert.Equal(4, again.BigGroups.Count);
        Assert.True(again.BigGroups[1].IsArchived);
        Assert.Equal("Renamed", again.BigGroups[1].Name);
        Assert.DoesNotContain(again.SuggestedGroupIds, id => big.Groups.Any(g => g.Id == id));
    }

    [Fact]
    public async Task Last_big_group_can_be_archived_and_a_created_one_counts_toward_the_limit_by_default()
    {
        using var w = new LedgerWorld();
        var dto = await Read(w);
        foreach (var b in dto.BigGroups)
        {
            await new UpdateBigGroupCommandHandler(w.Db).Handle(new UpdateBigGroupCommand
            {
                UserId = w.User.Id, Id = b.Id, Name = b.Name, Color = b.Color, IsArchived = true,
            }, CancellationToken.None);
        }

        var created = await new CreateBigGroupCommandHandler(w.Db).Handle(
            new CreateBigGroupCommand { UserId = w.User.Id, Name = "Mới", Color = 4 }, CancellationToken.None);

        Assert.True(created.CountsTowardDailyLimit);
        Assert.Empty((await Read(w)).SuggestedGroupIds);
    }

    [Fact]
    public async Task Suggestions_put_most_used_first_then_default_order_and_skip_archived()
    {
        using var w = new LedgerWorld();
        var dto = await Read(w);
        var rent = dto.BigGroups[1].Groups[0].Id;
        await Spend(w, rent);
        await Spend(w, rent);

        var after = await Read(w);

        Assert.Equal(4, after.SuggestedGroupIds.Count);
        Assert.Equal(rent, after.SuggestedGroupIds[0]);
        Assert.Equal(dto.BigGroups[0].Groups[0].Id, after.SuggestedGroupIds[1]);
        Assert.Equal(rent, after.LastGroupId);
    }

    [Fact]
    public async Task Another_users_or_archived_group_is_rejected_on_create()
    {
        using var w = new LedgerWorld();
        var mine = (await Read(w)).BigGroups[0].Groups[0];
        var theirs = (await Read(w, w.Other.Id)).BigGroups[0].Groups[0].Id;

        await Assert.ThrowsAsync<NotFoundException>(() => Spend(w, theirs));
        await new UpdateSpendingGroupCommandHandler(w.Db).Handle(new UpdateSpendingGroupCommand
        {
            UserId = w.User.Id, Id = mine.Id, Name = mine.Name, Icon = mine.Icon, IsArchived = true,
            BigGroupId = w.Db.SpendingGroups.Single(g => g.Id == mine.Id).BigGroupId,
        }, CancellationToken.None);
        await Assert.ThrowsAsync<InvalidOperationException>(() => Spend(w, mine.Id));
        Assert.Empty(w.Db.Transactions);
    }

    [Fact]
    public async Task Group_is_ignored_on_rows_that_do_not_take_money_out_of_the_wallet()
    {
        using var w = new LedgerWorld(300_000m);
        var group = (await Read(w)).BigGroups[0].Groups[0].Id;

        var result = await Spend(w, group, mode: PayerMode.PartnerTra, total: 100_000m, debt: 60_000m);

        Assert.Null(result.Transaction.SpendingGroupId);
    }

    [Fact]
    public async Task Changing_the_group_keeps_wallet_and_partner_balances()
    {
        using var w = new LedgerWorld(300_000m);
        var groups = (await Read(w)).BigGroups[0].Groups;
        var id = (await Spend(w, groups[0].Id)).Transaction.Id;
        var wallet = w.WalletBalance();
        var partner = w.PartnerBalance();

        var changed = await new ChangeSpendingGroupCommandHandler(w.Db).Handle(
            new ChangeSpendingGroupCommand { UserId = w.User.Id, Id = id, SpendingGroupId = groups[1].Id }, CancellationToken.None);
        Assert.Equal(groups[1].Id, changed.SpendingGroupId);
        Assert.Equal("Đi chợ", changed.SpendingGroupName);
        var cleared = await new ChangeSpendingGroupCommandHandler(w.Db).Handle(
            new ChangeSpendingGroupCommand { UserId = w.User.Id, Id = id, SpendingGroupId = null }, CancellationToken.None);

        Assert.Null(cleared.SpendingGroupId);
        Assert.Equal(wallet, w.WalletBalance());
        Assert.Equal(partner, w.PartnerBalance());
    }

    [Fact]
    public async Task Changing_group_of_another_users_transaction_or_to_another_users_group_is_rejected()
    {
        using var w = new LedgerWorld();
        var mine = (await Read(w)).BigGroups[0].Groups[0].Id;
        var theirs = (await Read(w, w.Other.Id)).BigGroups[0].Groups[0].Id;
        var myTx = (await Spend(w, null)).Transaction.Id;
        var theirTx = (await Spend(w, null, w.Other.Id)).Transaction.Id;

        await Assert.ThrowsAsync<NotFoundException>(() => new ChangeSpendingGroupCommandHandler(w.Db).Handle(
            new ChangeSpendingGroupCommand { UserId = w.User.Id, Id = theirTx, SpendingGroupId = mine }, CancellationToken.None));
        await Assert.ThrowsAsync<NotFoundException>(() => new ChangeSpendingGroupCommandHandler(w.Db).Handle(
            new ChangeSpendingGroupCommand { UserId = w.User.Id, Id = myTx, SpendingGroupId = theirs }, CancellationToken.None));
        Assert.Null((await w.Db.Transactions.AsNoTracking().SingleAsync(t => t.Id == myTx)).SpendingGroupId);
    }

    [Fact]
    public async Task Group_in_a_locked_month_can_still_be_changed()
    {
        using var w = new LedgerWorld();
        var group = (await Read(w)).BigGroups[0].Groups[0].Id;
        var id = (await Spend(w, null)).Transaction.Id;
        w.Db.Transactions.Single(t => t.Id == id).TransactionDate = DateTime.UtcNow.AddMonths(-3);
        await w.Db.SaveChangesAsync();

        var dto = await new ChangeSpendingGroupCommandHandler(w.Db).Handle(
            new ChangeSpendingGroupCommand { UserId = w.User.Id, Id = id, SpendingGroupId = group }, CancellationToken.None);

        Assert.Equal(group, dto.SpendingGroupId);
    }

    [Fact]
    public async Task Duplicate_group_name_is_rejected_and_group_can_move_between_big_groups()
    {
        using var w = new LedgerWorld();
        var dto = await Read(w);
        await Assert.ThrowsAsync<InvalidOperationException>(() => new CreateSpendingGroupCommandHandler(w.Db).Handle(
            new CreateSpendingGroupCommand { UserId = w.User.Id, Name = "ăn uống", Icon = "tag", BigGroupId = dto.BigGroups[1].Id }, CancellationToken.None));

        var g = dto.BigGroups[0].Groups[0];
        var moved = await new UpdateSpendingGroupCommandHandler(w.Db).Handle(new UpdateSpendingGroupCommand
        {
            UserId = w.User.Id, Id = g.Id, Name = g.Name, Icon = g.Icon, BigGroupId = dto.BigGroups[1].Id,
        }, CancellationToken.None);
        Assert.Equal(g.Id, moved.Id);
        Assert.Equal(dto.BigGroups[1].Id, w.Db.SpendingGroups.Single(x => x.Id == g.Id).BigGroupId);
    }
}
