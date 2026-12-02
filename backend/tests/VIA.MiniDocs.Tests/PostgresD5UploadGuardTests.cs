using Microsoft.EntityFrameworkCore;
using Npgsql;
using VIA.MiniDocs.Domain;
using VIA.MiniDocs.Infrastructure;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed class PostgresD5UploadGuardTests(PostgresTestDatabase fixture) : IClassFixture<PostgresTestDatabase>
{
  [Fact]
  public async Task CatalogGateRejectsWeakenedMetadataFingerprintConstraint()
  {
    await using var database = await fixture.CreateDatabaseAsync();
    await fixture.PrepareRuntimeAsync(database);
    await using (var migrator = fixture.CreateMigratorPeer(database)) await migrator.Database.MigrateAsync();
    await PostgresTestDatabase.VerifyPermissionsAsync(database);
    await database.Database.ExecuteSqlRawAsync("""
        ALTER TABLE minidocs.file_operations DROP CONSTRAINT ck_d5_request_metadata_hash;
        ALTER TABLE minidocs.file_operations ADD CONSTRAINT ck_d5_request_metadata_hash CHECK (true)
        """);
    var error = await Assert.ThrowsAsync<PostgresException>(() => PostgresTestDatabase.VerifyPermissionsAsync(database));
    Assert.Contains("unexpected D5 metadata fingerprint constraint", error.MessageText, StringComparison.Ordinal);
  }

  [Fact]
  public async Task SameWorkspaceDispatchWaitsAndRejectsWhileOtherWorkspaceRemainsAvailable()
  {
    await using var database = await fixture.CreateDatabaseAsync();
    await fixture.PrepareRuntimeAsync(database);
    await using (var migrator = fixture.CreateMigratorPeer(database)) await migrator.Database.MigrateAsync();
    await PostgresTestDatabase.VerifyPermissionsAsync(database);
    var workspace = Guid.NewGuid();
    var otherWorkspace = Guid.NewGuid();
    var topic = await PostgresSeed.InsertActiveWorkspaceAsync(database, Guid.NewGuid(), workspace, "d5-guard");
    var otherTopic = await PostgresSeed.InsertActiveWorkspaceAsync(database, Guid.NewGuid(), otherWorkspace, "d5-guard-other");
    await using var first = fixture.CreateRuntimePeer(database);
    await using var second = fixture.CreateRuntimePeer(database);
    await using var observer = fixture.CreatePeer(database);
    var firstDocument = Guid.NewGuid();
    var firstOperation = Guid.NewGuid();
    var secondDocument = Guid.NewGuid();
    var secondOperation = Guid.NewGuid();
    var otherDocument = Guid.NewGuid();
    var otherOperation = Guid.NewGuid();
    foreach (var (doc, op, ws, root) in new[]
    {
      (firstDocument, firstOperation, workspace, topic),
      (secondDocument, secondOperation, workspace, topic),
      (otherDocument, otherOperation, otherWorkspace, otherTopic)
    })
    {
      var reserved = await LocalWriteTransaction.ExecuteAsync(first, ct =>
          OperationLeasePersistence.TryReserveUploadAsync(first, ws, doc, root, op, Guid.NewGuid(),
              "PDF", DocumentKind.Note, ct), value => value);
      Assert.Equal(LocalWriteStatus.Committed, reserved.Status);
    }
    await using var blocker = await first.Database.BeginTransactionAsync();
    Assert.NotNull(await OperationLeasePersistence.TryBeginUploadAsync(first, workspace,
        firstDocument, firstOperation, 1, Guid.NewGuid(), TimeSpan.FromMinutes(1)));
    var pid = 0;
    var contender = LocalWriteTransaction.ExecuteAsync(second, async ct =>
    {
      Volatile.Write(ref pid, await second.Database.SqlQueryRaw<int>("""SELECT pg_backend_pid() AS "Value" """).SingleAsync(ct));
      return await OperationLeasePersistence.TryBeginUploadAsync(second, workspace,
          secondDocument, secondOperation, 1, Guid.NewGuid(), TimeSpan.FromMinutes(1), ct);
    }, value => value is not null);
    try { await PostgresWait.ForBlockedAsync(observer, () => Volatile.Read(ref pid), contender); }
    catch { await blocker.RollbackAsync(); try { await contender; } catch { } throw; }
    await blocker.CommitAsync();
    var exception = await Assert.ThrowsAnyAsync<Exception>(async () => { await contender; });
    Assert.Equal("ck_d5_upload_uncertain", Assert.IsType<PostgresException>(exception.GetBaseException()).ConstraintName);
    var separate = await LocalWriteTransaction.ExecuteAsync(second, ct =>
        OperationLeasePersistence.TryBeginUploadAsync(second, otherWorkspace, otherDocument,
            otherOperation, 1, Guid.NewGuid(), TimeSpan.FromMinutes(1), ct), value => value is not null);
    Assert.Equal(LocalWriteStatus.Committed, separate.Status);
    var saved = await observer.FileOperations.ObserveAllWorkspaces().AsNoTracking()
        .SingleAsync(op => op.Id == secondOperation);
    Assert.Equal(FileOperationState.Prepared, saved.State);
    Assert.Equal(0, saved.AttemptNo);
  }
}
