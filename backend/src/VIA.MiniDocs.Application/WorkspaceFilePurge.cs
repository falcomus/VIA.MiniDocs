using VIA.MiniDocs.Domain;

namespace VIA.MiniDocs.Application;

public sealed record FilePurgeFence(Guid Owner, long Version, Guid RemoteFileId);
public sealed record FilePurgeStart(Guid OperationId, string State);
/// <summary>A missing fence means the reservation commit was not acknowledged; never send.</summary>
public sealed record FilePurgeAdmission(FilePurgeFence? Fence);

public interface IWorkspaceFilePurgeStore
{
  Task<DocumentWriteResult<FilePurgeAdmission>> BeginAsync(Guid document, DocumentVersionCondition version,
      Guid operation, Guid owner, TimeSpan lease, CancellationToken cancellationToken);
  Task<bool> MarkUnknownAsync(Guid document, Guid operation, FilePurgeFence fence, CancellationToken cancellationToken);
  Task<bool> CompleteAsync(Guid document, Guid operation, FilePurgeFence fence, CancellationToken cancellationToken);
  Task<bool> CanDispatchAsync(Guid document, Guid operation, FilePurgeFence fence, CancellationToken cancellationToken);
}

/// <summary>Commits a one-shot delete fence before the remote call and never retries an uncertain delete.</summary>
public sealed class WorkspaceFilePurge(IWorkspaceFileReadStore reads, IWorkspaceFilePurgeStore store, IViaDocsFiles files)
{
  public async Task<DocumentWriteResult<FilePurgeStart>> StartAsync(Guid document,
      DocumentVersionCondition version, Guid operation, CancellationToken cancellationToken)
  {
    if (version.Invalid is { } invalid) return DocumentWriteResult<FilePurgeStart>.Reject(invalid);
    var access = await reads.FindForPurgeAsync(document, cancellationToken);
    if (access is null) return DocumentWriteResult<FilePurgeStart>.Reject(DocumentWriteFailure.Missing);
    var owner = Guid.NewGuid();
    var reserved = await store.BeginAsync(document, version, operation, owner, TimeSpan.FromMinutes(2), cancellationToken);
    if (reserved.Failure is { } rejected) return DocumentWriteResult<FilePurgeStart>.Reject(rejected);
    if (reserved.Value!.Fence is not { } fence)
      return DocumentWriteResult<FilePurgeStart>.Success(new(operation, "delete_in_flight"));
    if (fence.RemoteFileId != access.RemoteFile.Value)
    {
      var marked = await store.MarkUnknownAsync(document, operation, fence, CancellationToken.None);
      return DocumentWriteResult<FilePurgeStart>.Success(new(operation, marked ? "delete_unknown" : "delete_in_flight"));
    }
    try
    {
      // A fresh fence check precedes the call; database state and HTTP cannot be made atomic.
      if (!await store.CanDispatchAsync(document, operation, fence, cancellationToken))
        return DocumentWriteResult<FilePurgeStart>.Success(new(operation, "delete_in_flight"));
      // Recheck after D3 authentication at the real transport boundary, not just before entering D3.
      var used = 0;
      var remote = await files.DeleteAsync(access.Identity, access.RemoteFile, cancellationToken,
          async token => Interlocked.Exchange(ref used, 1) == 0 &&
              await store.CanDispatchAsync(document, operation, fence, token));
      if (remote is ViaDocsResult<ViaDocsDeletion>.Success { Value: ViaDocsDeletion.LogicalDeletionConfirmed })
      {
        if (await store.CompleteAsync(document, operation, fence, CancellationToken.None))
          return DocumentWriteResult<FilePurgeStart>.Success(new(operation, "completed"));
      }
    }
    catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { }
    var unknown = await store.MarkUnknownAsync(document, operation, fence, CancellationToken.None);
    return DocumentWriteResult<FilePurgeStart>.Success(new(operation, unknown ? "delete_unknown" : "delete_in_flight"));
  }
}
