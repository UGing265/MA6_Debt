using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddReminderSettings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "debt_reminder_day",
                table: "users",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<bool>(
                name: "debt_reminder_enabled",
                table: "users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateOnly>(
                name: "debt_reminder_last_sent_on",
                table: "users",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<TimeOnly>(
                name: "debt_reminder_time",
                table: "users",
                type: "time without time zone",
                nullable: false,
                defaultValue: new TimeOnly(9, 0, 0));

            migrationBuilder.AddColumn<bool>(
                name: "log_reminder_enabled",
                table: "users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateOnly>(
                name: "log_reminder_last_sent_on",
                table: "users",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<TimeOnly>(
                name: "log_reminder_time",
                table: "users",
                type: "time without time zone",
                nullable: false,
                defaultValue: new TimeOnly(21, 0, 0));

            migrationBuilder.AddColumn<string>(
                name: "language",
                table: "push_subscriptions",
                type: "character varying(2)",
                maxLength: 2,
                nullable: false,
                defaultValue: "vi");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "debt_reminder_day",
                table: "users");

            migrationBuilder.DropColumn(
                name: "debt_reminder_enabled",
                table: "users");

            migrationBuilder.DropColumn(
                name: "debt_reminder_last_sent_on",
                table: "users");

            migrationBuilder.DropColumn(
                name: "debt_reminder_time",
                table: "users");

            migrationBuilder.DropColumn(
                name: "log_reminder_enabled",
                table: "users");

            migrationBuilder.DropColumn(
                name: "log_reminder_last_sent_on",
                table: "users");

            migrationBuilder.DropColumn(
                name: "log_reminder_time",
                table: "users");

            migrationBuilder.DropColumn(
                name: "language",
                table: "push_subscriptions");
        }
    }
}
