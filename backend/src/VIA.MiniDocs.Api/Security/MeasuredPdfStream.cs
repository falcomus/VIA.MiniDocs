using System.Security.Cryptography;

namespace VIA.MiniDocs.Api.Security;

internal sealed class PdfTooLargeException : IOException;

/// <summary>Measures the bytes actually read from a PDF request and exposes a digest only after EOF.</summary>
internal sealed class MeasuredPdfStream : Stream
{
  internal const long MaximumBytes = 25L * 1024 * 1024;
  private static readonly byte[] Signature = "%PDF-"u8.ToArray();
  private readonly Stream source;
  private readonly byte[] prefix;
  private readonly IncrementalHash hash = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
  private int prefixPosition;
  private bool finished;
  private byte[]? digest;

  private MeasuredPdfStream(Stream source, byte[] prefix)
  {
    this.source = source;
    this.prefix = prefix;
  }

  internal long BytesRead { get; private set; }
  internal bool TooLarge { get; private set; }
  internal byte[]? CompletedDigest => finished ? digest : null;

  internal static async Task<MeasuredPdfStream?> OpenAsync(Stream source, CancellationToken cancellationToken)
  {
    var prefix = new byte[Signature.Length];
    var count = await source.ReadAtLeastAsync(prefix, prefix.Length, false, cancellationToken);
    return count == prefix.Length && prefix.AsSpan().SequenceEqual(Signature)
        ? new MeasuredPdfStream(source, prefix) : null;
  }

  public override bool CanRead => true;
  public override bool CanSeek => false;
  public override bool CanWrite => false;
  public override long Length => throw new NotSupportedException();
  public override long Position { get => throw new NotSupportedException(); set => throw new NotSupportedException(); }

  public override async ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default)
  {
    if (buffer.IsEmpty || finished) return 0;
    int count;
    if (prefixPosition < prefix.Length)
    {
      count = Math.Min(buffer.Length, prefix.Length - prefixPosition);
      prefix.AsMemory(prefixPosition, count).CopyTo(buffer);
      prefixPosition += count;
    }
    else
    {
      count = await source.ReadAsync(buffer, cancellationToken);
    }
    if (count == 0)
    {
      digest = hash.GetHashAndReset();
      finished = true;
      return 0;
    }
    BytesRead = checked(BytesRead + count);
    if (BytesRead > MaximumBytes)
    {
      TooLarge = true;
      throw new PdfTooLargeException();
    }
    hash.AppendData(buffer.Span[..count]);
    return count;
  }

  public override Task<int> ReadAsync(byte[] buffer, int offset, int count, CancellationToken cancellationToken) =>
      ReadAsync(buffer.AsMemory(offset, count), cancellationToken).AsTask();
  public override int Read(byte[] buffer, int offset, int count) =>
      throw new NotSupportedException("Synchronous request reads are not supported.");
  public override void Flush() => throw new NotSupportedException();
  public override long Seek(long offset, SeekOrigin origin) => throw new NotSupportedException();
  public override void SetLength(long value) => throw new NotSupportedException();
  public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();
  protected override void Dispose(bool disposing)
  {
    if (disposing) hash.Dispose();
    base.Dispose(disposing);
  }
}
