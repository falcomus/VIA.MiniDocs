using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace VIA.MiniDocs.Infrastructure.Persistence.Migrations;

[DbContext(typeof(MiniDocsDbContext))]
[Migration("20261128120000_FileUploads")]
public sealed class FileUploads : Migration
{
  protected override void Up(MigrationBuilder migrationBuilder)
  {
    using var stream = typeof(FileUploads).Assembly.GetManifestResourceStream(
        "VIA.MiniDocs.Infrastructure.Persistence.Migrations.D5.FileUploads.sql")
        ?? throw new InvalidOperationException("Missing file uploads migration.");
    using var reader = new StreamReader(stream);
    migrationBuilder.Sql(reader.ReadToEnd());
  }

  protected override void Down(MigrationBuilder migrationBuilder) =>
      throw new NotSupportedException("Restore the verified pre-upgrade backup with writes stopped.");
}
