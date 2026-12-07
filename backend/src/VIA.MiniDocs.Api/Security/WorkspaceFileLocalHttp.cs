using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using VIA.MiniDocs.Application;
using VIA.MiniDocs.Domain;
using VIA.MiniDocs.Infrastructure;

namespace VIA.MiniDocs.Api.Security;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
internal sealed record PageCountUpdate([property: JsonRequired] int PageCount,
    [property: JsonRequired] string Source);

internal sealed record LocalFileOperation(Guid Id, string Kind, string State, DateTime UpdatedAt);
internal sealed record CompletedDeleteOperation(Guid Id, string Kind, string State, DateTime CompletedAt);
internal sealed record PreviewPending(string State);
internal sealed record UploadRecoveryCandidate(Guid? RequestId);
internal sealed record TrashDeleteStatus(string? State, Guid? OperationId);
internal sealed record UploadRequestStatus(Guid RequestId, LocalFileOperation? Operation,
    Guid? DocumentId, string State);

internal static partial class WorkspaceMetadataHttp
{
  internal static void MapD5Local(this WebApplication app)
  {
    var routes = app.MapGroup("/api/v1").WithMetadata(new SessionRoute(), new WorkspaceMetadataRoute())
        .RequireAuthorization(WorkspacePolicies.ActiveWorkspace)
        .ProducesProblem(400).ProducesProblem(401).ProducesProblem(403)
        .ProducesProblem(500).ProducesProblem(503);
    routes.MapPut("/documents/{id:guid}/page-count", UpdatePageCount)
        .D6Write<PageCountUpdate>().D6Versioned().Produces<DocumentItem>();
    routes.MapPost("/documents/{id:guid}/trash", TrashDocument)
        .WithMetadata(new ValidateSessionAntiforgery()).D6Versioned().Produces<DocumentItem>();
    routes.MapGet("/trash", ListTrash).Produces<Page<DocumentItem>>();
    routes.MapGet("/trash/{id:guid}/delete-status", GetTrashDeleteStatus)
        .Produces<TrashDeleteStatus>().ProducesProblem(404);
    routes.MapPost("/trash/{id:guid}/restore", RestoreDocument)
        .WithMetadata(new ValidateSessionAntiforgery()).D6Versioned().Produces<DocumentItem>();
    routes.MapDelete("/trash/{id:guid}", PurgeDocument)
        .WithMetadata(new ValidateSessionAntiforgery()).D6Versioned()
        .Produces<LocalFileOperation>(202);
    routes.MapGet("/trash/{id:guid}/operations/{requestId:guid}", GetDeleteRequest)
        .Produces<LocalFileOperation>().ProducesProblem(404);
    routes.MapGet("/upload-requests/recovery", FindUploadRecoveryCandidate)
        .Produces<UploadRecoveryCandidate>();
    routes.MapGet("/upload-requests/{requestId:guid}", GetUploadRequest)
        .Produces<UploadRequestStatus>().ProducesProblem(404);
    routes.MapPost("/documents/uploads", UploadDocument)
        .WithMetadata(new ValidateSessionAntiforgery()).Accepts<IFormFile>("multipart/form-data")
        .Produces<DocumentItem>(201).Produces<UploadRequestStatus>(202)
        .ProducesProblem(409).ProducesProblem(413).ProducesProblem(415);
    routes.MapGet("/operations/{id:guid}", GetFileOperation)
        .Produces<LocalFileOperation>().ProducesProblem(404);
    routes.MapMethods("/documents/{id:guid}/content", ["GET", "HEAD"], GetFileContent)
        .Produces(StatusCodes.Status200OK).Produces(StatusCodes.Status206PartialContent)
        .Produces(StatusCodes.Status304NotModified).Produces(StatusCodes.Status416RangeNotSatisfiable)
        .ProducesProblem(404);
    routes.MapGet("/documents/{id:guid}/preview", GetFilePreview)
        .Produces(StatusCodes.Status200OK).Produces<PreviewPending>(202).ProducesProblem(404);
  }

  private static async Task<IResult> UpdatePageCount(Guid id, HttpContext ctx,
      WorkspaceLocalFileWrites writes, CancellationToken ct)
  {
    var (match, precondition) = ReadMatch(ctx);
    if (precondition is not null) return precondition;
    var (input, error) = await BoundedJson.ReadAsync<PageCountUpdate>(ctx, ct);
    if (error is not null) return error;
    if (input!.PageCount is < 1 or > 100000 || input.Source is not ("viewer" or "pdf_import"))
      return BoundedJson.Invalid(ctx);
    var source = input.Source == "viewer" ? PageCountSource.Viewer : PageCountSource.PdfImport;
    var result = await writes.ChangePageCountAsync(id, DecodeVersion(match), input.PageCount, source, ct);
    return result.Failure is { } failure ? DocumentFailure(ctx, failure)
        : WithTag(Item(result.Value!), result.Value!.Row.Version);
  }

  private static Task<IResult> TrashDocument(Guid id, HttpContext ctx,
      WorkspaceLocalFileWrites writes, CancellationToken ct) => ChangeTrash(id, ctx, writes, false, ct);

  private static Task<IResult> RestoreDocument(Guid id, HttpContext ctx,
      WorkspaceLocalFileWrites writes, CancellationToken ct) => ChangeTrash(id, ctx, writes, true, ct);

  private static async Task<IResult> ChangeTrash(Guid id, HttpContext ctx,
      WorkspaceLocalFileWrites writes, bool restore, CancellationToken ct)
  {
    var (match, precondition) = ReadMatch(ctx);
    if (precondition is not null) return precondition;
    var result = await writes.ChangeTrashAsync(id, DecodeVersion(match), restore, ct);
    return result.Failure is { } failure ? DocumentFailure(ctx, failure)
        : WithTag(TrashItem(result.Value!), result.Value!.Row.Version);
  }

  private static async Task<IResult> ListTrash(HttpContext ctx, MiniDocsDbContext db,
      AdministratorCursor cursor, CancellationToken ct)
  {
    const string list = "workspace-trash";
    var workspace = db.AuthorizedWorkspaceId!.Value;
    if (!cursor.TryRead(ctx.Request, workspace, list, out var limit, out var after))
      return InvalidCursor(ctx);
    var query = db.Documents.AsNoTracking().Where(d => d.DeletedAt != null);
    if (after is { } id) query = query.Where(d => d.Id.CompareTo(id) > 0);
    var rows = await WorkspaceDocumentWriteStore.WithTags(db, query.OrderBy(d => d.Id).Take(limit + 1))
        .ToListAsync(ct);
    var next = rows.Count > limit ? cursor.Create(workspace, list, limit, rows[limit - 1].Row.Id) : null;
    return Results.Ok(new Page<DocumentItem>(rows.Take(limit).Select(TrashItem).ToArray(), next));
  }

  private static async Task<IResult> GetTrashDeleteStatus(Guid id, HttpContext ctx,
      MiniDocsDbContext db, CancellationToken ct)
  {
    var workspace = db.AuthorizedWorkspaceId!.Value;
    // A single statement reads the document, active operation and database time in one snapshot.
    var row = await db.Documents.AsNoTracking()
        .Where(d => d.WorkspaceId == workspace && d.Id == id && d.DeletedAt != null)
        .Select(d => new
        {
          d.Availability,
          Operation = db.FileOperations.AsNoTracking()
              .Where(o => o.WorkspaceId == workspace && o.DocumentId == d.Id &&
                  (o.State == FileOperationState.Prepared || o.State == FileOperationState.InFlight ||
                   o.State == FileOperationState.RemoteKnown || o.State == FileOperationState.Unknown ||
                   o.State == FileOperationState.DeleteInFlight || o.State == FileOperationState.DeleteUnknown))
              .Select(o => new { o.Id, o.Kind, o.State, LeaseValid = o.LeaseUntil > DateTime.UtcNow })
              .FirstOrDefault()
        }).SingleOrDefaultAsync(ct);
    if (row is null) return Missing(ctx);
    if (row.Availability != DocumentAvailability.DeletePending)
      return Results.Ok(new TrashDeleteStatus(null, null));
    var op = row.Operation;
    var isDelete = op?.Kind == FileOperationKind.Delete;
    var state = isDelete && op!.State == FileOperationState.DeleteInFlight && op.LeaseValid
        ? "delete_in_flight" : "delete_unknown";
    return Results.Ok(new TrashDeleteStatus(state, isDelete ? op!.Id : null));
  }

  private static async Task<IResult> PurgeDocument(Guid id, HttpContext ctx,
      WorkspaceFilePurge purge, MiniDocsDbContext db, CancellationToken ct)
  {
    var (match, precondition) = ReadMatch(ctx);
    if (precondition is not null) return precondition;
    if (ctx.Request.Headers["X-Request-ID"].Count != 1 ||
        !Guid.TryParse(ctx.Request.Headers["X-Request-ID"].ToString(), out var requestId) || requestId == Guid.Empty)
      return BoundedJson.Invalid(ctx);
    var operationId = DeleteOperationId(db.AuthorizedWorkspaceId!.Value, id, requestId);
    var result = await purge.StartAsync(id, DecodeVersion(match), operationId, ct);
    if (result.Failure is { } failure) return DocumentFailure(ctx, failure);
    var accepted = result.Value!;
    var operation = await db.FileOperations.AsNoTracking()
        .SingleOrDefaultAsync(op => op.Id == accepted.OperationId && op.Kind == FileOperationKind.Delete && op.DocumentId == id, ct);
    var receipt = operation is null
        ? await db.FileOperationReceipts.AsNoTracking()
            .SingleOrDefaultAsync(r => r.OperationId == accepted.OperationId, ct)
        : null;
    if (operation is null && receipt is null) return FileUnavailable(ctx);
    ctx.Response.Headers.RetryAfter = "3";
    return Results.Accepted("/api/v1/operations/" + accepted.OperationId.ToString("D"),
        operation is not null ? ToLocalOperation(operation) :
            new LocalFileOperation(accepted.OperationId, "delete", "completed", receipt!.CompletedAt));
  }

  private static DocumentItem TrashItem(DocumentSnapshot data) =>
      data.Row.Availability == DocumentAvailability.DeletePending
          ? new(new DocumentDto(data.Row.Id, data.Row.Title, data.Row.FileName,
              data.Row.Kind == DocumentKind.Meeting ? "meeting" : "note", data.Row.DocumentDate,
              data.Row.TopicId, data.Tags, data.Row.PageCount, "delete_pending", data.Row.DeletedAt, TranscriptStatus(data.Row)),
              Etag(data.Row.Version))
          : Item(data);

  // Discover only a correlation in the authorized workspace. Status recovery remains in GetUploadRequest.
  private static async Task<IResult> FindUploadRecoveryCandidate(MiniDocsDbContext db, CancellationToken ct)
  {
    var requestId = await db.FileOperations.AsNoTracking()
        .Where(op => op.Kind == FileOperationKind.Upload && op.RequestId != null &&
            (op.State == FileOperationState.Prepared || op.State == FileOperationState.InFlight ||
             op.State == FileOperationState.RemoteKnown || op.State == FileOperationState.Unknown))
        // A possibly dispatched operation takes precedence over prepared reservations.
        .OrderBy(op => op.State == FileOperationState.Prepared ? 1 : 0)
        .ThenBy(op => op.UpdatedAt).ThenBy(op => op.Id)
        .Select(op => op.RequestId).FirstOrDefaultAsync(ct);
    return Results.Ok(new UploadRecoveryCandidate(requestId));
  }

  private static async Task<IResult> GetUploadRequest(Guid requestId, HttpContext ctx,
      MiniDocsDbContext db, WorkspaceFileMaintenance maintenance, WorkspaceFileUploads uploads, CancellationToken ct)
  {
    await maintenance.RunAsync(ct);
    var operation = await db.FileOperations.AsNoTracking()
        .SingleOrDefaultAsync(op => op.RequestId == requestId && op.Kind == FileOperationKind.Upload, ct);
    if (operation is { State: FileOperationState.Prepared } && operation.UpdatedAt <= DateTime.UtcNow.AddMinutes(-15))
    {
      await maintenance.RecoverStalePreparedAsync(operation.DocumentId, operation.Id, operation.Version, ct);
      operation = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(op => op.Id == operation.Id, ct);
    }
    if (operation is { State: FileOperationState.InFlight })
    {
      await maintenance.RecoverExpiredAsync(operation.DocumentId, operation.Id, operation.Version, ct);
      operation = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(op => op.Id == operation.Id, ct);
    }
    if (operation is { State: FileOperationState.RemoteKnown })
    {
      await uploads.RecoverKnownAsync(operation.Id, ct);
      operation = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(op => op.Id == operation.Id, ct);
    }
    if (operation is not null)
      return Results.Ok(new UploadRequestStatus(requestId, ToLocalOperation(operation),
          operation.DocumentId, OperationState(operation.State)));
    var retired = await db.UploadRequestTombstones.AsNoTracking().AnyAsync(t => t.RequestId == requestId, ct);
    return retired ? Results.Ok(new UploadRequestStatus(requestId, null, null, "retired"))
        : SessionHttp.Problem(ctx, 404, "operation_not_found", "The operation was not found.");
  }

  // Versioned namespace prevents a caller-chosen request ID from becoming a global database key.
  // The stable mapping also survives deletion of the document and retains receipt lookup by scope.
  private static Guid DeleteOperationId(Guid workspace, Guid document, Guid request) =>
      new(SHA256.HashData(Encoding.UTF8.GetBytes($"minidocs:purge:v1:{workspace:D}:{document:D}:{request:D}")).AsSpan(0, 16));

  private static Task<IResult> GetDeleteRequest(Guid id, Guid requestId, HttpContext ctx,
      MiniDocsDbContext db, WorkspaceFileMaintenance maintenance, WorkspaceFileUploads uploads, CancellationToken ct)
  {
    if (requestId == Guid.Empty) return Task.FromResult(BoundedJson.Invalid(ctx));
    return ReadFileOperation(DeleteOperationId(db.AuthorizedWorkspaceId!.Value, id, requestId), ctx,
        db, maintenance, uploads, ct, id);
  }

  private static Task<IResult> GetFileOperation(Guid id, HttpContext ctx,
      MiniDocsDbContext db, WorkspaceFileMaintenance maintenance, WorkspaceFileUploads uploads, CancellationToken ct) =>
      ReadFileOperation(id, ctx, db, maintenance, uploads, ct);

  private static async Task<IResult> ReadFileOperation(Guid id, HttpContext ctx,
      MiniDocsDbContext db, WorkspaceFileMaintenance maintenance, WorkspaceFileUploads uploads, CancellationToken ct,
      Guid? deleteDocument = null)
  {
    await maintenance.RunAsync(ct);
    var operation = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(op => op.Id == id, ct);
    if (deleteDocument is { } document && operation is not null &&
        (operation.Kind != FileOperationKind.Delete || operation.DocumentId != document))
      return SessionHttp.Problem(ctx, 404, "operation_not_found", "The operation was not found.");
    if (operation is { State: FileOperationState.Prepared, Kind: FileOperationKind.Upload } &&
        operation.UpdatedAt <= DateTime.UtcNow.AddMinutes(-15))
    {
      await maintenance.RecoverStalePreparedAsync(operation.DocumentId, operation.Id, operation.Version, ct);
      operation = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(op => op.Id == id, ct);
    }
    if (operation is { State: FileOperationState.InFlight, Kind: FileOperationKind.Upload })
    {
      await maintenance.RecoverExpiredAsync(operation.DocumentId, operation.Id, operation.Version, ct);
      operation = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(op => op.Id == id, ct);
    }
    if (operation is { State: FileOperationState.RemoteKnown, Kind: FileOperationKind.Upload })
    {
      await uploads.RecoverKnownAsync(operation.Id, ct);
      operation = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(op => op.Id == id, ct);
    }
    if (operation is { State: FileOperationState.DeleteInFlight, Kind: FileOperationKind.Delete } &&
        operation.LeaseUntil <= DateTime.UtcNow)
    {
      await maintenance.RecoverExpiredDeleteAsync(operation.DocumentId, operation.Id, operation.Version, ct);
      operation = await db.FileOperations.AsNoTracking().SingleOrDefaultAsync(op => op.Id == id, ct);
    }
    if (operation is not null) return Results.Ok(ToLocalOperation(operation));
    var receipt = await db.FileOperationReceipts.AsNoTracking()
        .SingleOrDefaultAsync(r => r.OperationId == id && r.CompletedAt > DateTime.UtcNow.AddDays(-30), ct);
    return receipt is null
        ? SessionHttp.Problem(ctx, 404, "operation_not_found", "The operation was not found.")
        : Results.Ok(new CompletedDeleteOperation(id, "delete", "completed", receipt.CompletedAt));
  }

  private static LocalFileOperation ToLocalOperation(FileOperation operation) =>
      new(operation.Id, operation.Kind == FileOperationKind.Upload ? "upload" : "delete",
          OperationState(operation.State), operation.UpdatedAt);

  private static string OperationState(FileOperationState state) => state switch
  {
    FileOperationState.Prepared => "prepared",
    FileOperationState.InFlight => "in_flight",
    FileOperationState.RemoteKnown => "remote_known",
    FileOperationState.Unknown => "unknown",
    FileOperationState.DeleteInFlight => "delete_in_flight",
    FileOperationState.DeleteUnknown => "delete_unknown",
    FileOperationState.Completed => "completed",
    FileOperationState.Failed => "failed",
    _ => throw new InvalidOperationException("Unexpected file operation state.")
  };
}
