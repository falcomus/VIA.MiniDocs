namespace VIA.MiniDocs.Application;

/// <summary>An authorized document and the exact verified technical identity bound to its workspace.</summary>
public sealed record WorkspaceFileAccess(ViaDocsBoundIdentity Identity, ViaDocsFileId RemoteFile);

public interface IWorkspaceFileReadStore
{
  Task<WorkspaceFileAccess?> FindAsync(Guid documentId, CancellationToken cancellationToken);
  Task<WorkspaceFileAccess?> FindForPurgeAsync(Guid documentId, CancellationToken cancellationToken);
  Task<ViaDocsBoundIdentity?> FindForUploadAsync(CancellationToken cancellationToken);
}

public sealed class WorkspaceFileReads(IWorkspaceFileReadStore store, IViaDocsFiles files)
{
  public Task<WorkspaceFileAccess?> FindAsync(Guid documentId, CancellationToken cancellationToken) =>
      store.FindAsync(documentId, cancellationToken);

  public Task<ViaDocsResult<ViaDocsOriginal>> ReadAsync(WorkspaceFileAccess access, bool head,
      ViaDocsByteRange? range, ViaDocsFileValidator? validator, CancellationToken cancellationToken) =>
      files.GetContentAsync(access.Identity, access.RemoteFile, head, range, validator, cancellationToken);

  public Task<ViaDocsResult<ViaDocsPreview>> PreviewAsync(WorkspaceFileAccess access, int size,
      ViaDocsFileValidator? validator, CancellationToken cancellationToken) =>
      files.GetPreviewAsync(access.Identity, access.RemoteFile, size, validator, cancellationToken);

  public Task<ViaDocsResult<ViaDocsFileMetadata>> MetadataAsync(WorkspaceFileAccess access,
      CancellationToken cancellationToken) =>
      files.GetMetadataAsync(access.Identity, access.RemoteFile, cancellationToken);
}
