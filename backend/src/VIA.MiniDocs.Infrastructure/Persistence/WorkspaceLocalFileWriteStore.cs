using System.Data;
using Microsoft.EntityFrameworkCore;
using VIA.MiniDocs.Application;
using VIA.MiniDocs.Domain;

namespace VIA.MiniDocs.Infrastructure;

public sealed class WorkspaceLocalFileWriteStore(MiniDocsDbContext db) : IWorkspaceLocalFileWriteStore
{
  private Guid Workspace => db.AuthorizedWorkspaceId ?? throw new InvalidOperationException("An active workspace is required.");

  public async Task<DocumentWriteResult<T>> ExecuteAsync<T>(Func<CancellationToken, Task<DocumentWriteResult<T>>> work,
      CancellationToken cancellationToken) where T : class
  {
    DocumentWriteResult<T>? rejected = null;
    var result = await LocalWriteTransaction.ExecuteAsync(db, async token =>
        await WorkspaceMetadataPersistence.LockAsync(db, Workspace, token) ? await work(token) :
            DocumentWriteResult<T>.Reject(DocumentWriteFailure.Conflict),
        outcome =>
        {
          if (outcome.Failure is null) return true;
          rejected = outcome;
          return false;
        }, IsolationLevel.ReadCommitted, cancellationToken);
    return result.Status == LocalWriteStatus.Committed ? result.Value! :
        rejected ?? DocumentWriteResult<T>.Reject(DocumentWriteFailure.Conflict);
  }

  public Task<Document?> FindAsync(Guid id, bool includeTrash, CancellationToken cancellationToken) =>
      (includeTrash ? db.Documents.AsNoTracking() : WorkspaceDocumentWriteStore.Visible(db))
          .SingleOrDefaultAsync(d => d.Id == id, cancellationToken);

  public Task<DocumentSnapshot?> ReadAsync(Guid id, CancellationToken cancellationToken) =>
      WorkspaceDocumentWriteStore.WithTags(db, db.Documents.AsNoTracking().Where(d => d.Id == id))
          .SingleOrDefaultAsync(cancellationToken);

  public Task<bool> ChangePageCountAsync(Guid id, long version, int count, PageCountSource source,
      CancellationToken cancellationToken) =>
      DocumentPersistence.TryChangePageCountAsync(db, Workspace, id, version, count, source, cancellationToken);

  public Task<bool> ChangeTrashAsync(Guid id, long version, bool restore, CancellationToken cancellationToken) =>
      restore ? TrashPersistence.TryRestoreAsync(db, Workspace, id, version, cancellationToken) :
          TrashPersistence.TryTrashAsync(db, Workspace, id, version, cancellationToken);
}
