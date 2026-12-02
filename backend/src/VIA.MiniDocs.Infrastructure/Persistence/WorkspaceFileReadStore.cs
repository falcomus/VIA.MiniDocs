using Microsoft.EntityFrameworkCore;
using VIA.MiniDocs.Application;
using VIA.MiniDocs.Domain;

namespace VIA.MiniDocs.Infrastructure;

public sealed class WorkspaceFileReadStore(MiniDocsDbContext db) : IWorkspaceFileReadStore
{
  public async Task<WorkspaceFileAccess?> FindAsync(Guid documentId, CancellationToken cancellationToken)
      => await FindCoreAsync(documentId, false, cancellationToken);

  public async Task<WorkspaceFileAccess?> FindForPurgeAsync(Guid documentId, CancellationToken cancellationToken)
      => await FindCoreAsync(documentId, true, cancellationToken);

  public async Task<ViaDocsBoundIdentity?> FindForUploadAsync(CancellationToken cancellationToken)
  {
    var workspace = db.AuthorizedWorkspaceId ?? throw new InvalidOperationException("An active workspace is required.");
    var account = await db.ViaDocsAccounts.AsNoTracking()
        .Where(a => a.WorkspaceId == workspace && a.ApplicationId != null && a.VerifiedAt != null)
        .Select(a => new { a.Id, a.ApplicationName, a.ApplicationId }).SingleOrDefaultAsync(cancellationToken);
    return account is null ? null : new ViaDocsBoundIdentity(
        new ViaDocsPreparedIdentity(workspace, account.ApplicationName, new(account.Id)), account.ApplicationId!.Value);
  }

  private async Task<WorkspaceFileAccess?> FindCoreAsync(Guid documentId, bool trashed, CancellationToken cancellationToken)
  {
    var workspace = db.AuthorizedWorkspaceId ?? throw new InvalidOperationException("An active workspace is required.");
    var documents = trashed
        ? db.Documents.AsNoTracking().Where(d => d.DeletedAt != null)
        : WorkspaceDocumentWriteStore.Visible(db);
    var document = await documents.Where(d => d.Id == documentId && d.WorkspaceId == workspace &&
            (d.Availability == DocumentAvailability.Available ||
              trashed && d.Availability == DocumentAvailability.Missing) && d.ViaFileId != null)
        .Select(d => d.ViaFileId).SingleOrDefaultAsync(cancellationToken);
    if (document is null) return null;
    var account = await db.ViaDocsAccounts.AsNoTracking()
        .Where(a => a.WorkspaceId == workspace && a.ApplicationId != null && a.VerifiedAt != null)
        .Select(a => new { a.Id, a.ApplicationName, a.ApplicationId })
        .SingleOrDefaultAsync(cancellationToken);
    return account is null ? null :
        new WorkspaceFileAccess(new ViaDocsBoundIdentity(
            new ViaDocsPreparedIdentity(workspace, account.ApplicationName, new(account.Id)),
            account.ApplicationId!.Value), new(document.Value));
  }
}
