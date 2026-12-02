using System.Data;

namespace VIA.MiniDocs.Infrastructure;

/// <summary>Bounded receipt maintenance and fenced recovery of file operations.</summary>
public sealed class WorkspaceFileMaintenance(MiniDocsDbContext db)
{
  public async Task RunAsync(CancellationToken cancellationToken)
  {
    var workspace = db.AuthorizedWorkspaceId ?? throw new InvalidOperationException("An active workspace is required.");
    await LocalWriteTransaction.ExecuteAsync(db, async token =>
    {
      await OperationRetentionPersistence.RetireCompletedUploadsAsync(db, workspace, 64, token);
      await OperationRetentionPersistence.RemoveExpiredReceiptsAsync(db, workspace, 64, token);
      return true;
    }, value => value, IsolationLevel.ReadCommitted, cancellationToken);
  }

  /// <summary>Abandon only stale prepared uploads; the same D2 lock/version checks exclude a concurrent dispatch.</summary>
  public async Task RecoverStalePreparedAsync(Guid document, Guid operation, long version, CancellationToken cancellationToken)
  {
    var workspace = db.AuthorizedWorkspaceId ?? throw new InvalidOperationException("An active workspace is required.");
    await LocalWriteTransaction.ExecuteAsync(db, token => OperationLeasePersistence.TryFailUnstartedUploadAsync(
        db, workspace, document, operation, version, token), value => value,
        IsolationLevel.ReadCommitted, cancellationToken);
  }

  /// <summary>Expired delete leases authorize no further remote writes; only mark the result unknown.</summary>
  public async Task RecoverExpiredDeleteAsync(Guid document, Guid operation, long version, CancellationToken cancellationToken)
  {
    var workspace = db.AuthorizedWorkspaceId ?? throw new InvalidOperationException("An active workspace is required.");
    await LocalWriteTransaction.ExecuteAsync(db, token => TrashPersistence.TryRecoverExpiredDeleteAsync(
        db, workspace, document, operation, version, token), value => value,
        IsolationLevel.ReadCommitted, cancellationToken);
  }

  public async Task RecoverExpiredAsync(Guid document, Guid operation, long version, CancellationToken cancellationToken)
  {
    var workspace = db.AuthorizedWorkspaceId ?? throw new InvalidOperationException("An active workspace is required.");
    await LocalWriteTransaction.ExecuteAsync(db, token => OperationLeasePersistence.TryRecoverExpiredUploadAsync(
        db, workspace, document, operation, version, token), value => value,
        IsolationLevel.ReadCommitted, cancellationToken);
  }
}
