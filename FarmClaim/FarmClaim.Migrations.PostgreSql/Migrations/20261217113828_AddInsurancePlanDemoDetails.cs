using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FarmClaim.Migrations.PostgreSql.Migrations
{
    /// <inheritdoc />
    public partial class AddInsurancePlanDemoDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Category",
                table: "InsurancePlans",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CoverageDetails",
                table: "InsurancePlans",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Exclusions",
                table: "InsurancePlans",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TermsAndConditions",
                table: "InsurancePlans",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Category",
                table: "InsurancePlans");

            migrationBuilder.DropColumn(
                name: "CoverageDetails",
                table: "InsurancePlans");

            migrationBuilder.DropColumn(
                name: "Exclusions",
                table: "InsurancePlans");

            migrationBuilder.DropColumn(
                name: "TermsAndConditions",
                table: "InsurancePlans");
        }
    }
}
