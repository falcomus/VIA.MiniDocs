using System.Security.Cryptography;
using System.Text;
using VIA.MiniDocs.Api.Security;
using Xunit;

namespace VIA.MiniDocs.Tests;

public sealed class MeasuredPdfStreamTests
{
  [Fact]
  public async Task DigestIsAvailableOnlyAfterCompleteRead()
  {
    var bytes = Encoding.UTF8.GetBytes("%PDF-1.7\ncontent");
    await using var source = new MemoryStream(bytes);
    await using var stream = await MeasuredPdfStream.OpenAsync(source, default);
    Assert.NotNull(stream);
    var buffer = new byte[3];
    Assert.Null(stream.CompletedDigest);
    while (await stream.ReadAsync(buffer) > 0) { }
    Assert.Equal(bytes.Length, stream.BytesRead);
    Assert.Equal(SHA256.HashData(bytes), stream.CompletedDigest);
    Assert.True(source.CanRead);
  }

  [Theory]
  [InlineData("")]
  [InlineData("%PDF")]
  [InlineData("not a PDF")]
  public async Task InvalidSignatureNeverCreatesAStream(string contents)
  {
    await using var source = new MemoryStream(Encoding.UTF8.GetBytes(contents));
    Assert.Null(await MeasuredPdfStream.OpenAsync(source, default));
  }

  [Fact]
  public async Task ExceedingLimitNeverProducesACompleteDigest()
  {
    var bytes = new byte[MeasuredPdfStream.MaximumBytes + 1];
    "%PDF-"u8.CopyTo(bytes);
    await using var source = new MemoryStream(bytes);
    await using var stream = await MeasuredPdfStream.OpenAsync(source, default);
    Assert.NotNull(stream);
    var buffer = new byte[65536];
    await Assert.ThrowsAsync<PdfTooLargeException>(async () =>
    {
      while (await stream.ReadAsync(buffer) > 0) { }
    });
    Assert.Null(stream.CompletedDigest);
  }
}
