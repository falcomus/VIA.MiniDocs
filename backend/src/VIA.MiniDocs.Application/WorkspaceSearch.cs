using System.Text.RegularExpressions;

namespace VIA.MiniDocs.Application;

public sealed record WorkspaceSearchCriteria(string[] Terms, string Mode, string Sort,
    Guid? TopicId, Guid[] TagIds, DateOnly? From, DateOnly? To);
public sealed record SearchPosition(Guid Id, string? Title, DateOnly? Date, long? Score);
public sealed record WorkspaceSearchMatch(DocumentSnapshot Document, long Score, string[] Terms,
    int? HitPage, string? HitTerm);

/// <summary>Tokenization follows JavaScript's quoted phrases and ECMAScript whitespace.
/// PostgreSQL normalizes both terms and stored text using the same Unicode operation.</summary>
public static partial class WorkspaceSearch
{
  // ECMAScript \s differs from .NET's \s (notably FEFF and NEL).
  [GeneratedRegex("\"([^\"]+)\"|([^\\u0009-\\u000D\\u0020\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000\\uFEFF]+)", RegexOptions.CultureInvariant)]
  private static partial Regex TermsPattern();

  public static string[] ParseTerms(string query) => TermsPattern().Matches(query)
      .Select(match => match.Groups[1].Success ? match.Groups[1].Value : match.Groups[2].Value).ToArray();
}
