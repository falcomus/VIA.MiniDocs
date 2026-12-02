using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using VIA.MiniDocs.Application;

namespace VIA.MiniDocs.Infrastructure;

public sealed class WorkspaceFilePurgeStore(MiniDocsDbContext db) : IWorkspaceFilePurgeStore
{
  private Guid Workspace => db.AuthorizedWorkspaceId ?? throw new InvalidOperationException("An active workspace is required.");

  public Task<bool> CanDispatchAsync(Guid document, Guid operation, FilePurgeFence fence, CancellationToken cancellationToken) =>
      db.FileOperations.AsNoTracking().AnyAsync(o => o.WorkspaceId == Workspace && o.DocumentId == document &&
          o.Id == operation && o.Kind == Domain.FileOperationKind.Delete && o.State == Domain.FileOperationState.DeleteInFlight &&
          o.RemoteFileId == fence.RemoteFileId && o.LeaseOwner == fence.Owner && o.Version == fence.Version &&
          o.LeaseUntil > DateTime.UtcNow, cancellationToken);

  public async Task<DocumentWriteResult<FilePurgeAdmission>> BeginAsync(Guid document, DocumentVersionCondition version,
      Guid operation, Guid owner, TimeSpan lease, CancellationToken cancellationToken)
  {
    DocumentWriteResult<FilePurgeAdmission>? rejected = null;
    var committing = false;
    LocalWriteResult<DocumentWriteResult<FilePurgeAdmission>> result;
    try
    {
      result = await LocalWriteTransaction.ExecuteAsync(db, async token =>
      {
        if (!await WorkspaceMetadataPersistence.LockAsync(db, Workspace, token))
          return DocumentWriteResult<FilePurgeAdmission>.Reject(DocumentWriteFailure.Conflict);
        var row = await db.Documents.AsNoTracking().SingleOrDefaultAsync(d => d.Id == document, token);
        if (row is null) return DocumentWriteResult<FilePurgeAdmission>.Reject(DocumentWriteFailure.Missing);
        if (row.Version != version.Version) return DocumentWriteResult<FilePurgeAdmission>.Reject(DocumentWriteFailure.VersionMismatch);
        var leaseResult = await TrashPersistence.TryBeginPurgeAsync(db, Workspace, document, row.Version,
            operation, owner, lease, token);
        return leaseResult is { } value
            ? DocumentWriteResult<FilePurgeAdmission>.Success(new(new FilePurgeFence(value.Fence.Owner, value.Fence.Version, value.RemoteFileId)))
            : DocumentWriteResult<FilePurgeAdmission>.Reject(DocumentWriteFailure.Conflict);
      }, outcome =>
      {
        if (outcome.Failure is null) return true;
        rejected = outcome;
        return false;
      }, IsolationLevel.ReadCommitted, cancellationToken, committing: () => committing = true);
    }
    catch (Exception exception) when (committing && IsAmbiguousCommit(exception))
    {
      // The API resolves the preallocated ID by a new read. No fence escapes this path.
      return DocumentWriteResult<FilePurgeAdmission>.Success(new(null));
    }
    return result.Status == LocalWriteStatus.Committed ? result.Value! :
        rejected ?? DocumentWriteResult<FilePurgeAdmission>.Reject(DocumentWriteFailure.Conflict);
  }

  public async Task<bool> MarkUnknownAsync(Guid document, Guid operation, FilePurgeFence fence,
      CancellationToken cancellationToken)
  {
    return await CommitAsync(token => TrashPersistence.TryMarkDeleteUnknownAsync(db, Workspace, document, operation,
        new OperationFence(fence.Owner, fence.Version), token), cancellationToken);
  }

  public async Task<bool> CompleteAsync(Guid document, Guid operation, FilePurgeFence fence,
      CancellationToken cancellationToken)
  {
    var reservation = new PurgeReservation(fence.RemoteFileId, new OperationFence(fence.Owner, fence.Version));
    return await CommitAsync(token => TrashPersistence.TryCompleteConfirmedPurgeAsync(db, Workspace, document,
        operation, reservation, token), cancellationToken);
  }
  private async Task<bool> CommitAsync(Func<CancellationToken, Task<bool>> command, CancellationToken cancellationToken)
  {
    var committing = false;
    try
    {
      var result = await LocalWriteTransaction.ExecuteAsync(db, command, value => value,
          IsolationLevel.ReadCommitted, cancellationToken, committing: () => committing = true);
      return result.Status == LocalWriteStatus.Committed && result.Value;
    }
    catch (Exception exception) when (committing && IsAmbiguousCommit(exception))
    {
      // No successful completion is inferred from a missing acknowledgement.
      return false;
    }
  }

  private static bool IsAmbiguousCommit(Exception exception) =>
      exception is NpgsqlException and not PostgresException ||
      exception.GetBaseException() is IOException or TimeoutException or OperationCanceledException;
}
