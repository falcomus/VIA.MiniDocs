using VIA.MiniDocs.Domain;

namespace VIA.MiniDocs.Application;

public interface IMeasuredPdfUpload
{
  Stream Content { get; }
  long BytesRead { get; }
  byte[]? CompletedDigest { get; }
  bool TooLarge { get; }
  Task<bool> EndOfRequestAsync(CancellationToken cancellationToken);
}

public sealed record FileUploadInput(Guid RequestId, Guid TopicId, string Title, DocumentKind Kind,
    DateOnly? DocumentDate, string FileName);
public enum FileUploadAdmission { Started, Existing, Retired, Uncertain, Rejected, StateConflict, CommitUncertain }
public enum FileUploadOutcome { Completed, Pending, Conflict, Retired, Uncertain, Invalid, Unavailable, TooLarge, StateConflict, PrerequisiteUnavailable }
public sealed record FileUploadFence(Guid Owner, long Version);
public sealed record FileUploadReservation(FileUploadAdmission Admission, Guid DocumentId, Guid OperationId,
    long DocumentVersion, long? VerifiedSize, byte[]? VerifiedDigest, bool? SameMetadata,
    bool Completed = false);
public sealed record FileUploadBeginResult(FileUploadAdmission Admission, FileUploadFence? Fence = null);
public sealed record FileUploadResult(FileUploadOutcome Outcome, Guid RequestId, Guid? DocumentId, Guid? OperationId);
public sealed record FileUploadRecovery(Guid DocumentId, Guid OperationId, long DocumentVersion,
    FileUploadFence Fence, Guid RemoteId, long Size, byte[] Digest);

public interface IWorkspaceFileUploadStore
{
  Task<FileUploadReservation> ReserveAsync(FileUploadInput input, Guid document, Guid operation,
      CancellationToken cancellationToken);
  Task<FileUploadBeginResult> BeginAsync(Guid document, Guid operation, Guid owner, CancellationToken cancellationToken);
  Task<bool> FailPreparedAsync(Guid document, Guid operation, CancellationToken cancellationToken);
  Task<FileUploadFence?> RecordRemoteAsync(Guid document, Guid operation, FileUploadFence fence,
      Guid remote, CancellationToken cancellationToken);
  Task<FileUploadFence?> RecordDigestAsync(Guid document, Guid operation, FileUploadFence fence,
      long size, byte[] digest, CancellationToken cancellationToken);
  Task<bool> CompleteAsync(Guid document, Guid operation, long documentVersion, FileUploadFence fence,
      Guid remote, long size, byte[] digest, CancellationToken cancellationToken);
  Task<FileUploadRecovery?> ReclaimAsync(Guid operation, Guid owner, CancellationToken cancellationToken);
  Task<bool> CanDispatchAsync(Guid document, Guid operation, FileUploadFence fence, CancellationToken cancellationToken);
}

/// <summary>Runs each upload once after its reservation is committed and verifies the exact returned remote file.</summary>
public sealed class WorkspaceFileUploads(IWorkspaceFileUploadStore store, IWorkspaceFileReadStore reads, IViaDocsFiles files)
{
  public async Task RecoverKnownAsync(Guid operation, CancellationToken cancellationToken)
  {
    var identity = await reads.FindForUploadAsync(cancellationToken);
    if (identity is null) return;
    var recovery = await store.ReclaimAsync(operation, Guid.NewGuid(), cancellationToken);
    if (recovery is null) return;
    var result = await files.GetMetadataAsync(identity, new(recovery.RemoteId), cancellationToken);
    if (result is not ViaDocsResult<ViaDocsFileMetadata>.Success verified ||
        verified.Value.Id.Value != recovery.RemoteId || verified.Value.Size != recovery.Size ||
        verified.Value.Sha256.Length != 64 || !verified.Value.Sha256.All(Uri.IsHexDigit)) return;
    var digest = Convert.FromHexString(verified.Value.Sha256);
    if (!System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(digest, recovery.Digest)) return;
    await store.CompleteAsync(recovery.DocumentId, recovery.OperationId, recovery.DocumentVersion,
        recovery.Fence, recovery.RemoteId, recovery.Size, digest, CancellationToken.None);
  }

  public async Task<FileUploadResult> UploadAsync(FileUploadInput input, IMeasuredPdfUpload upload,
      CancellationToken cancellationToken)
  {
    var access = await reads.FindForUploadAsync(cancellationToken);
    if (access is null) return Result(FileUploadOutcome.PrerequisiteUnavailable, input);
    var document = Guid.NewGuid();
    var operation = Guid.NewGuid();
    var owner = Guid.NewGuid();
    var reserved = await store.ReserveAsync(input, document, operation, cancellationToken);
    if (reserved.Admission == FileUploadAdmission.Retired) return Result(FileUploadOutcome.Retired, input);
    if (reserved.Admission == FileUploadAdmission.Uncertain) return Result(FileUploadOutcome.Uncertain, input);
    if (reserved.Admission == FileUploadAdmission.Rejected) return Result(FileUploadOutcome.Invalid, input);
    if (reserved.Admission == FileUploadAdmission.StateConflict) return Result(FileUploadOutcome.StateConflict, input);
    if (reserved.Admission == FileUploadAdmission.CommitUncertain)
      return await FinishBeforeDispatchAsync(input, document, operation, FileUploadOutcome.Unavailable);
    if (reserved.Admission == FileUploadAdmission.Existing)
    {
      if (reserved.SameMetadata == false) return Result(FileUploadOutcome.Conflict, input);
      var buffer = new byte[32768];
      while (await upload.Content.ReadAsync(buffer, cancellationToken) != 0) { }
      if (!await upload.EndOfRequestAsync(cancellationToken)) return Result(FileUploadOutcome.Invalid, input);
      if (reserved.VerifiedDigest is not null && upload.CompletedDigest is { } digest &&
          (reserved.VerifiedSize != upload.BytesRead ||
           !System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(reserved.VerifiedDigest, digest)))
        return Result(FileUploadOutcome.Conflict, input);
      var confirmed = reserved.SameMetadata == true && reserved.Completed &&
          reserved.VerifiedDigest is not null && upload.CompletedDigest is not null;
      return new(confirmed ? FileUploadOutcome.Completed : FileUploadOutcome.Pending,
          input.RequestId, reserved.DocumentId, reserved.OperationId);
    }
    // D3 invokes this one-shot authority only after its local preparation and authentication.
    var dispatch = new UploadDispatch(store, document, operation, owner);
    ViaDocsUpload outcome;
    try
    {
      outcome = await files.UploadAsync(access,
          new ViaDocsPdfUpload(upload.Content, input.FileName) { Dispatch = dispatch }, cancellationToken);
    }
    catch (OperationCanceledException) when (dispatch.Fence is null)
    {
      // The SQL command accepts only prepared/version 1. Even an ambiguous begin commit
      // cannot be reset once in_flight; the original cancellation is not a non-send proof.
      await store.FailPreparedAsync(document, operation, CancellationToken.None);
      throw;
    }
    var candidate = outcome switch
    {
      ViaDocsUpload.Accepted accepted => accepted.Candidate,
      ViaDocsUpload.Failed failed => failed.Candidate,
      _ => null
    };
    if (dispatch.Fence is not { } authorization)
    {
      if (candidate is not null)
        throw new InvalidOperationException("The upload transport returned a candidate without dispatch authorization.");
      var failure = dispatch.Admission switch
      {
        FileUploadAdmission.Uncertain => FileUploadOutcome.Uncertain,
        FileUploadAdmission.StateConflict => FileUploadOutcome.StateConflict,
        _ => FileUploadOutcome.Unavailable
      };
      return await FinishBeforeDispatchAsync(input, document, operation, failure);
    }
    if (candidate is null && upload.TooLarge) return Result(FileUploadOutcome.TooLarge, input);
    if (candidate is null) return new(FileUploadOutcome.Pending, input.RequestId, document, operation);
    var fence = await store.RecordRemoteAsync(document, operation, authorization, candidate.Id.Value, CancellationToken.None);
    if (fence is null) return new(FileUploadOutcome.Pending, input.RequestId, document, operation);
    if (upload.TooLarge) return Result(FileUploadOutcome.TooLarge, input);
    if (upload.CompletedDigest is not { } measured || upload.BytesRead <= 0 ||
        !await upload.EndOfRequestAsync(cancellationToken))
      return new(FileUploadOutcome.Pending, input.RequestId, document, operation);
    fence = await store.RecordDigestAsync(document, operation, fence, upload.BytesRead, measured, CancellationToken.None);
    if (fence is null) return new(FileUploadOutcome.Pending, input.RequestId, document, operation);
    if (outcome is not ViaDocsUpload.Accepted)
      return new(FileUploadOutcome.Pending, input.RequestId, document, operation);
    var metadata = await files.GetMetadataAsync(access, candidate.Id, cancellationToken);
    if (metadata is not ViaDocsResult<ViaDocsFileMetadata>.Success verified ||
        verified.Value.Id != candidate.Id || verified.Value.Size != upload.BytesRead ||
        verified.Value.Sha256.Length != 64 || !verified.Value.Sha256.All(Uri.IsHexDigit))
      return new(FileUploadOutcome.Pending, input.RequestId, document, operation);
    var remoteDigest = Convert.FromHexString(verified.Value.Sha256);
    if (!System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(measured, remoteDigest))
      return new(FileUploadOutcome.Pending, input.RequestId, document, operation);
    var completed = await store.CompleteAsync(document, operation, reserved.DocumentVersion, fence,
        candidate.Id.Value, verified.Value.Size, remoteDigest, CancellationToken.None);
    return new(completed ? FileUploadOutcome.Completed : FileUploadOutcome.Pending, input.RequestId, document, operation);
  }

  private async Task<FileUploadResult> FinishBeforeDispatchAsync(FileUploadInput input, Guid document,
      Guid operation, FileUploadOutcome failure)
  {
    // This is not a reset of an authorized dispatch. The existing D2 command checks
    // workspace, document, operation, prepared state and version under the same locks as Begin.
    if (await store.FailPreparedAsync(document, operation, CancellationToken.None))
      return Result(failure, input);
    // A competing transition or lost commit acknowledgement must be reconciled via status.
    return new(FileUploadOutcome.Pending, input.RequestId, document, operation);
  }

  private sealed class UploadDispatch(IWorkspaceFileUploadStore store, Guid document, Guid operation, Guid owner)
      : IViaDocsUploadDispatch
  {
    private int attempted;
    public FileUploadAdmission? Admission { get; private set; }
    public FileUploadFence? Fence { get; private set; }

    public async Task<bool> AuthorizeAsync(CancellationToken cancellationToken)
    {
      if (Interlocked.Exchange(ref attempted, 1) != 0) return false;
      cancellationToken.ThrowIfCancellationRequested();
      var result = await store.BeginAsync(document, operation, owner, cancellationToken);
      Admission = result.Admission;
      Fence = result.Fence;
      // Begin is committed before the final check. Neither a rejected check nor
      // cancellation afterwards authorizes resetting the in_flight state.
      return result.Admission == FileUploadAdmission.Started && Fence is { } fence &&
          await store.CanDispatchAsync(document, operation, fence, cancellationToken);
    }
  }

  private static FileUploadResult Result(FileUploadOutcome outcome, FileUploadInput input) =>
      new(outcome, input.RequestId, null, null);
}
