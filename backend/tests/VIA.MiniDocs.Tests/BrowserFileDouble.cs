using System.Collections.Concurrent;
using System.Security.Cryptography;
using VIA.MiniDocs.Application;

namespace VIA.MiniDocs.Tests;

/// <summary>Isolated, workspace-bound in-memory VIA.Docs transport for the browser regression.</summary>
internal sealed class BrowserFileDouble : IViaDocsFiles
{
  private readonly ConcurrentDictionary<(Guid Workspace, Guid File), (byte[] Bytes, string Name)> files = new();

  public async Task<ViaDocsUpload> UploadAsync(ViaDocsBoundIdentity identity, ViaDocsPdfUpload upload, CancellationToken token)
  {
    if (upload.Dispatch is { } dispatch && !await dispatch.AuthorizeAsync(token))
      return new ViaDocsUpload.Failed(new(ViaDocsFailureKind.LocalRejection));
    using var buffer = new MemoryStream();
    await upload.Content.CopyToAsync(buffer, token);
    var data = buffer.ToArray();
    var id = Guid.NewGuid();
    files[(identity.Prepared.WorkspaceId, id)] = (data, upload.FileName);
    return new ViaDocsUpload.Accepted(new(new(id), data.Length), data.Length);
  }

  public Task<ViaDocsResult<ViaDocsFileMetadata>> GetMetadataAsync(ViaDocsBoundIdentity identity,
      ViaDocsFileId id, CancellationToken token)
  {
    if (!files.TryGetValue((identity.Prepared.WorkspaceId, id.Value), out var file)) return Missing<ViaDocsFileMetadata>();
    return Task.FromResult<ViaDocsResult<ViaDocsFileMetadata>>(new ViaDocsResult<ViaDocsFileMetadata>.Success(
        new(id, file.Name, file.Bytes.Length, Convert.ToHexString(SHA256.HashData(file.Bytes)), DateTimeOffset.UtcNow,
            DateTimeOffset.UtcNow, ViaDocsPreviewState.Pending, null, null)));
  }

  public Task<ViaDocsResult<ViaDocsOriginal>> GetContentAsync(ViaDocsBoundIdentity identity, ViaDocsFileId id,
      bool head, ViaDocsByteRange? range, ViaDocsFileValidator? validator, CancellationToken token)
  {
    if (!files.TryGetValue((identity.Prepared.WorkspaceId, id.Value), out var file)) return Missing<ViaDocsOriginal>();
    var headers = new ViaDocsContentHeaders(ViaDocsFileMedia.Pdf, file.Bytes.Length, new(identity, id, null, "\"browser\""));
    return Task.FromResult<ViaDocsResult<ViaDocsOriginal>>(new ViaDocsResult<ViaDocsOriginal>.Success(
        new ViaDocsOriginal.Full(headers, head ? null : new Bytes(file.Bytes))));
  }

  public Task<ViaDocsResult<ViaDocsPreview>> GetPreviewAsync(ViaDocsBoundIdentity identity, ViaDocsFileId id,
      int size, ViaDocsFileValidator? validator, CancellationToken token) =>
      Task.FromResult<ViaDocsResult<ViaDocsPreview>>(new ViaDocsResult<ViaDocsPreview>.Success(new ViaDocsPreview.Fallback()));
  public async Task<ViaDocsResult<ViaDocsDeletion>> DeleteAsync(ViaDocsBoundIdentity identity, ViaDocsFileId id,
      CancellationToken token, Func<CancellationToken, Task<bool>>? authorizeDispatch = null)
  {
    if (authorizeDispatch is not null && !await authorizeDispatch(token))
      return new ViaDocsResult<ViaDocsDeletion>.Failure(new(ViaDocsFailureKind.LocalRejection));
    return files.TryRemove((identity.Prepared.WorkspaceId, id.Value), out _)
        ? new ViaDocsResult<ViaDocsDeletion>.Success(ViaDocsDeletion.LogicalDeletionConfirmed)
        : new ViaDocsResult<ViaDocsDeletion>.Success(ViaDocsDeletion.NotVisibleOrMissing);
  }
  public Task<ViaDocsResult<ViaDocsFilePage>> ListAsync(ViaDocsBoundIdentity identity, ViaDocsPageRequest page, CancellationToken token) =>
      throw new NotSupportedException();
  private static Task<ViaDocsResult<T>> Missing<T>() =>
      Task.FromResult<ViaDocsResult<T>>(new ViaDocsResult<T>.Failure(new(ViaDocsFailureKind.NotVisible)));

  private sealed class Bytes(byte[] content) : IViaDocsBody
  {
    private int position;
    public ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default)
    {
      cancellationToken.ThrowIfCancellationRequested();
      var count = Math.Min(buffer.Length, content.Length - position);
      content.AsMemory(position, count).CopyTo(buffer);
      position += count;
      return ValueTask.FromResult(count);
    }
    public ValueTask DisposeAsync() => ValueTask.CompletedTask;
  }
}
