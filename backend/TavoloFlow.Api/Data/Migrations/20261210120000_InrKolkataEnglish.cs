using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TavoloFlow.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class InrKolkataEnglish : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Drop the old EUR/en-only check constraints FIRST, otherwise
            // updating an existing EUR row to INR violates ck_restaurant_currency.
            migrationBuilder.DropCheckConstraint(
                name: "ck_restaurant_currency",
                table: "restaurants");

            migrationBuilder.DropCheckConstraint(
                name: "ck_restaurant_default_language",
                table: "restaurants");

            // Now existing rows can be converted, before the new INR constraints are added.
            migrationBuilder.Sql("UPDATE restaurants SET currency_code = 'INR' WHERE currency_code <> 'INR'");
            migrationBuilder.Sql("UPDATE restaurants SET time_zone = 'Asia/Kolkata' WHERE time_zone <> 'Asia/Kolkata'");
            migrationBuilder.Sql("UPDATE restaurants SET default_language = 'en' WHERE default_language <> 'en'");

            migrationBuilder.AlterColumn<string>(
                name: "time_zone",
                table: "restaurants",
                type: "character varying(64)",
                maxLength: 64,
                nullable: false,
                defaultValue: "Asia/Kolkata",
                oldClrType: typeof(string),
                oldType: "character varying(64)",
                oldMaxLength: 64,
                oldDefaultValue: "Europe/Rome");

            migrationBuilder.AlterColumn<string>(
                name: "currency_code",
                table: "restaurants",
                type: "character(3)",
                nullable: false,
                defaultValue: "INR",
                oldClrType: typeof(string),
                oldType: "character(3)",
                oldDefaultValue: "EUR");

            migrationBuilder.AddCheckConstraint(
                name: "ck_restaurant_currency",
                table: "restaurants",
                sql: "currency_code = 'INR'");

            migrationBuilder.AddCheckConstraint(
                name: "ck_restaurant_default_language",
                table: "restaurants",
                sql: "default_language IN ('en')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_restaurant_currency",
                table: "restaurants");

            migrationBuilder.DropCheckConstraint(
                name: "ck_restaurant_default_language",
                table: "restaurants");

            migrationBuilder.AlterColumn<string>(
                name: "time_zone",
                table: "restaurants",
                type: "character varying(64)",
                maxLength: 64,
                nullable: false,
                defaultValue: "Europe/Rome",
                oldClrType: typeof(string),
                oldType: "character varying(64)",
                oldMaxLength: 64,
                oldDefaultValue: "Asia/Kolkata");

            migrationBuilder.AlterColumn<string>(
                name: "currency_code",
                table: "restaurants",
                type: "character(3)",
                nullable: false,
                defaultValue: "EUR",
                oldClrType: typeof(string),
                oldType: "character(3)",
                oldDefaultValue: "INR");

            migrationBuilder.AddCheckConstraint(
                name: "ck_restaurant_currency",
                table: "restaurants",
                sql: "currency_code = 'EUR'");

            migrationBuilder.AddCheckConstraint(
                name: "ck_restaurant_default_language",
                table: "restaurants",
                sql: "default_language IN ('zh', 'it', 'en')");
        }
    }
}
