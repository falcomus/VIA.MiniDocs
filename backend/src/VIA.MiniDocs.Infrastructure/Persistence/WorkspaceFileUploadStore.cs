using System.Data;
using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using VIA.MiniDocs.Application;
using VIA.MiniDocs.Domain;

namespace VIA.MiniDocs.Infrastructure;

public sealed class WorkspaceFileUploadStore(MiniDocsDbContext db) : IWorkspaceFileUploadStore
{
  private Guid Workspace => db.AuthorizedWorkspaceId ?? throw new InvalidOperationException("An active workspace is required.");

  public async Task<FileUploadReservation> ReserveAsync(FileUploadInput input, Guid document, Guid operation,
      CancellationToken cancellationToken)
  {
    var committing = false;
    LocalWriteResult<FileUploadReservation> result;
    try
    {
      result = await LocalWriteTransaction.ExecuteAsync(db, async token =>
      {
        if (!await WorkspaceMetadataPersistence.LockAsync(db, Workspace, token)) return Rejected();
        var metadataHash = MetadataHash(input);
        await OperationRetentionPersistence.RetireCompletedUploadsAsync(db, Workspace, 64, token);
        await OperationRetentionPersistence.RemoveExpiredReceiptsAsync(db, Workspace, 64, token);
        var previous = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(o =>
            o.WorkspaceId == Workspace && o.RequestId == input.RequestId, token);
        if (previous is not null)
        {
          var existing = await db.Documents.AsNoTracking().SingleAsync(d =>
              d.WorkspaceId == Workspace && d.Id == previous.DocumentId, token);
          var stored = await db.Database.SqlQuery<byte[]?>($"""
              SELECT request_metadata_hash AS "Value" FROM minidocs.file_operations
              WHERE workspace_id = {Workspace} AND id = {previous.Id}
              """).SingleAsync(token);
          bool? same = stored is null ? null : CryptographicOperations.FixedTimeEquals(stored, metadataHash);
          return new FileUploadReservation(FileUploadAdmission.Existing, existing.Id, previous.Id,
              existing.Version, previous.VerifiedSize, previous.VerifiedSha256, same,
              previous.State == FileOperationState.Completed && existing.DeletedAt is null &&
              existing.Availability == DocumentAvailability.Available);
        }
        if (await db.UploadRequestTombstones.AsNoTracking().AnyAsync(t =>
            t.WorkspaceId == Workspace && t.RequestId == input.RequestId, token))
          return new(FileUploadAdmission.Retired, Guid.Empty, Guid.Empty, 0, null, null, false);
        var kind = (string)DomainTextConverters.DocumentKind.ConvertToProvider(input.Kind)!;
        var admission = await D2Commands.InvokeAsync<short>(db, $"""
            SELECT minidocs.command_d5_reserve_upload({Workspace}, {document}, {input.TopicId}, {operation},
              {input.RequestId}, {input.Title}, {kind}, {input.FileName}, {input.DocumentDate}, {metadataHash})
            """, token);
        if (admission != 1) return admission == 2
            ? new(FileUploadAdmission.Uncertain, Guid.Empty, Guid.Empty, 0, null, null, false) : Rejected();
        return new(FileUploadAdmission.Started, document, operation, 1, null, null, true);
      }, value => value.Admission != FileUploadAdmission.Rejected, IsolationLevel.ReadCommitted,
          cancellationToken, committing: () => committing = true);
    }
    catch (Exception exception) when (committing && IsAmbiguousCommit(exception))
    {
      // Do not infer success from a lost commit response or allocate another operation.
      return new(FileUploadAdmission.CommitUncertain, document, operation, 0, null, null, null);
    }
    return result.Status switch
    {
      LocalWriteStatus.Committed => result.Value!,
      LocalWriteStatus.ConcurrencyConflict => new(FileUploadAdmission.StateConflict, document, operation, 0, null, null, null),
      _ => Rejected()
    };
  }

  public async Task<FileUploadBeginResult> BeginAsync(Guid document, Guid operation, Guid owner, CancellationToken cancellationToken)
  {
    var committing = false;
    try
    {
      var result = await LocalWriteTransaction.ExecuteAsync(db, token =>
          OperationLeasePersistence.TryBeginUploadAsync(db, Workspace, document, operation, 1, owner,
              TimeSpan.FromMinutes(10), token), value => value.HasValue, IsolationLevel.ReadCommitted,
          cancellationToken, committing: () => committing = true);
      if (result.Status == LocalWriteStatus.Committed && result.Value is { } fence)
        return new(FileUploadAdmission.Started, new(fence.Owner, fence.Version));
      return new(FileUploadAdmission.StateConflict);
    }
    catch (Exception exception) when (exception.GetBaseException() is PostgresException
        { SqlState: PostgresErrorCodes.CheckViolation, ConstraintName: "ck_d5_upload_uncertain" })
    {
      // The trigger is the authoritative arbitration point for concurrent prepared uploads.
      return new(FileUploadAdmission.Uncertain);
    }
    catch (Exception exception) when (committing && IsAmbiguousCommit(exception))
    {
      // Never return a dispatch fence for an unacknowledged commit.
      return new(FileUploadAdmission.CommitUncertain);
    }
  }

  private static bool IsAmbiguousCommit(Exception exception) =>
      exception is NpgsqlException and not PostgresException ||
      exception.GetBaseException() is IOException or TimeoutException or OperationCanceledException;

  public async Task<bool> FailPreparedAsync(Guid document, Guid operation, CancellationToken cancellationToken)
  {
    var result = await LocalWriteTransaction.ExecuteAsync(db, token =>
        OperationLeasePersistence.TryFailUnstartedUploadAsync(db, Workspace, document, operation, 1, token),
        value => value, IsolationLevel.ReadCommitted, cancellationToken);
    return result.Status == LocalWriteStatus.Committed && result.Value;
  }

  public Task<bool> CanDispatchAsync(Guid document, Guid operation, FileUploadFence fence, CancellationToken cancellationToken) =>
      db.FileOperations.AsNoTracking().AnyAsync(o => o.WorkspaceId == Workspace && o.DocumentId == document &&
          o.Id == operation && o.Kind == FileOperationKind.Upload && o.State == FileOperationState.InFlight &&
          o.LeaseOwner == fence.Owner && o.Version == fence.Version && o.LeaseUntil > DateTime.UtcNow, cancellationToken);

  public async Task<FileUploadFence?> RecordRemoteAsync(Guid document, Guid operation, FileUploadFence fence,
      Guid remote, CancellationToken cancellationToken) => await WriteFenceAsync(token =>
          OperationLeasePersistence.TryRecordUploadRemoteAsync(db, Workspace, document, operation,
              new(fence.Owner, fence.Version), remote, token), cancellationToken);

  public async Task<FileUploadFence?> RecordDigestAsync(Guid document, Guid operation, FileUploadFence fence,
      long size, byte[] digest, CancellationToken cancellationToken) => await WriteFenceAsync(token =>
          OperationLeasePersistence.TryRecordUploadDigestAsync(db, Workspace, document, operation,
              new(fence.Owner, fence.Version), size, digest, token), cancellationToken);

  public async Task<bool> CompleteAsync(Guid document, Guid operation, long documentVersion, FileUploadFence fence,
      Guid remote, long size, byte[] digest, CancellationToken cancellationToken)
  {
    var result = await LocalWriteTransaction.ExecuteAsync(db, token =>
        OperationLeasePersistence.TryCompleteUploadAsync(db, Workspace, document, operation, documentVersion,
            new(fence.Owner, fence.Version), remote, size, digest, token), value => value,
        IsolationLevel.ReadCommitted, cancellationToken);
    return result.Status == LocalWriteStatus.Committed && result.Value;
  }

  public async Task<FileUploadRecovery?> ReclaimAsync(Guid operation, Guid owner, CancellationToken cancellationToken)
  {
    var result = await LocalWriteTransaction.ExecuteAsync(db, async token =>
    {
      var row = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(o => o.WorkspaceId == Workspace &&
          o.Id == operation && o.Kind == FileOperationKind.Upload && o.State == FileOperationState.RemoteKnown, token);
      if (row?.RemoteFileId is not { } remote || row.VerifiedSize is not { } size || row.VerifiedSha256 is not { } digest)
        return null;
      var document = await db.Documents.AsNoTracking().SingleOrDefaultAsync(d =>
          d.WorkspaceId == Workspace && d.Id == row.DocumentId, token);
      if (document is null) return null;
      var fence = await OperationLeasePersistence.TryReclaimKnownUploadAsync(db, Workspace, document.Id,
          operation, row.Version, owner, TimeSpan.FromMinutes(10), token);
      return fence is null ? null : new FileUploadRecovery(document.Id, operation, document.Version,
          new(fence.Value.Owner, fence.Value.Version), remote, size, digest);
    }, value => value is not null, IsolationLevel.ReadCommitted, cancellationToken);
    return result.Status == LocalWriteStatus.Committed ? result.Value : null;
  }

  private async Task<FileUploadFence?> WriteFenceAsync(Func<CancellationToken, Task<OperationFence?>> action,
      CancellationToken cancellationToken)
  {
    var result = await LocalWriteTransaction.ExecuteAsync(db, action, value => value.HasValue,
        IsolationLevel.ReadCommitted, cancellationToken);
    return result.Status == LocalWriteStatus.Committed && result.Value is { } fence
        ? new(fence.Owner, fence.Version) : null;
  }

  private static FileUploadReservation Rejected() =>
      new(FileUploadAdmission.Rejected, Guid.Empty, Guid.Empty, 0, null, null, false);

  private static byte[] MetadataHash(FileUploadInput input)
  {
    using var bytes = new MemoryStream();
    using (var writer = new BinaryWriter(bytes, Encoding.UTF8, leaveOpen: true))
    {
      writer.Write((byte)1); // Versioned, length-delimited BinaryWriter encoding; file bytes are never included.
      writer.Write(input.TopicId.ToByteArray());
      writer.Write(input.Title);
      writer.Write((int)input.Kind);
      writer.Write(input.DocumentDate?.DayNumber ?? -1);
      writer.Write(input.FileName);
    }
    return SHA256.HashData(bytes.GetBuffer().AsSpan(0, checked((int)bytes.Length)));
  }
}
