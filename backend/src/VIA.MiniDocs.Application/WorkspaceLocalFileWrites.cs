using VIA.MiniDocs.Domain;

namespace VIA.MiniDocs.Application;

/// <summary>Local, versioned file metadata and trash operations for one authorized workspace.</summary>
public interface IWorkspaceLocalFileWriteStore
{
  Task<DocumentWriteResult<T>> ExecuteAsync<T>(Func<CancellationToken, Task<DocumentWriteResult<T>>> work,
      CancellationToken cancellationToken) where T : class;
  Task<Document?> FindAsync(Guid id, bool includeTrash, CancellationToken cancellationToken);
  Task<DocumentSnapshot?> ReadAsync(Guid id, CancellationToken cancellationToken);
  Task<bool> ChangePageCountAsync(Guid id, long version, int count, PageCountSource source, CancellationToken cancellationToken);
  Task<bool> ChangeTrashAsync(Guid id, long version, bool restore, CancellationToken cancellationToken);
}

public sealed class WorkspaceLocalFileWrites(IWorkspaceLocalFileWriteStore store)
{
  public Task<DocumentWriteResult<DocumentSnapshot>> ChangePageCountAsync(Guid id,
      DocumentVersionCondition version, int count, PageCountSource source, CancellationToken cancellationToken) =>
      ChangeAsync(id, version, false, (row, token) =>
          store.ChangePageCountAsync(id, row.Version, count, source, token), cancellationToken);

  public Task<DocumentWriteResult<DocumentSnapshot>> ChangeTrashAsync(Guid id,
      DocumentVersionCondition version, bool restore, CancellationToken cancellationToken) =>
      ChangeAsync(id, version, true, (row, token) =>
          store.ChangeTrashAsync(id, row.Version, restore, token), cancellationToken);

  private Task<DocumentWriteResult<DocumentSnapshot>> ChangeAsync(Guid id,
      DocumentVersionCondition version, bool includeTrash, Func<Document, CancellationToken, Task<bool>> change,
      CancellationToken cancellationToken) => store.ExecuteAsync(async token =>
  {
    var row = await store.FindAsync(id, includeTrash, token);
    var failure = version.Invalid ?? (row is null ? DocumentWriteFailure.Missing :
        version.Version != row.Version ? DocumentWriteFailure.VersionMismatch : (DocumentWriteFailure?)null);
    if (failure is { } rejected) return DocumentWriteResult<DocumentSnapshot>.Reject(rejected);
    if (!await change(row!, token)) return DocumentWriteResult<DocumentSnapshot>.Reject(DocumentWriteFailure.Conflict);
    return await store.ReadAsync(id, token) is { } result
        ? DocumentWriteResult<DocumentSnapshot>.Success(result)
        : DocumentWriteResult<DocumentSnapshot>.Reject(DocumentWriteFailure.Missing);
  }, cancellationToken);
}
