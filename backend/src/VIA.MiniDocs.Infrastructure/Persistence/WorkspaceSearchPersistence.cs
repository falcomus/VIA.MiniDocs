using System.Data;
using Microsoft.EntityFrameworkCore;
using VIA.MiniDocs.Application;

namespace VIA.MiniDocs.Infrastructure;

/// <summary>Scores literal substring matches in PostgreSQL. Only the requested page of metadata
/// crosses the database boundary; the original transcript pages are never loaded into the API.</summary>
public static class WorkspaceSearchPersistence
{
  private static readonly string CombiningMarks = new(Enumerable.Range(0x0300, 0x70).Select(value => (char)value).ToArray());

  private sealed class MatchRow
  {
    public Guid Id { get; set; }
    public long Score { get; set; }
    public string[] Terms { get; set; } = [];
    public int? HitPage { get; set; }
    public string? HitTerm { get; set; }
  }

  public static async Task<IReadOnlyList<WorkspaceSearchMatch>> ReadAsync(MiniDocsDbContext db,
      WorkspaceSearchCriteria criteria, SearchPosition? after, int limit, CancellationToken ct)
  {
    var workspace = db.AuthorizedWorkspaceId ?? throw new InvalidOperationException("An active workspace is required.");
    if (limit is < 1 or > 100 || criteria.Mode is not ("title" or "full") ||
        criteria.Sort is not ("relevance" or "title" or "date-asc" or "date-desc"))
      throw new ArgumentException("Invalid search page.");

    // Both statements must observe the same committed data, including tags and document versions.
    // The transaction ends before sending the response; a cursor is not a cross-request snapshot.
    await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
    // All raw SQL relationships are explicitly workspace-bound. The second statement also uses the
    // normal EF visibility and isolation filters. No SQL fragments are constructed from user input.
    var rows = await db.Database.SqlQuery<MatchRow>($"""
        WITH RECURSIVE args AS (
          SELECT {workspace}::uuid AS workspace_id, {criteria.TopicId}::uuid AS topic_id,
            {criteria.TagIds}::uuid[] AS tags, {criteria.From}::date AS from_date, {criteria.To}::date AS to_date,
            {criteria.Terms}::text[] AS raw_terms, {CombiningMarks}::text AS marks,
            {criteria.Mode}::text AS mode, {criteria.Sort}::text AS sort,
            {after?.Id}::uuid AS after_id, {after?.Title}::text AS after_title,
            {after?.Date}::date AS after_date, {after?.Score}::bigint AS after_score
        ), topic_tree(id) AS (
          SELECT t.id FROM minidocs.topics t CROSS JOIN args a
          WHERE t.workspace_id = a.workspace_id AND t.id = a.topic_id
          UNION
          SELECT t.id FROM minidocs.topics t JOIN topic_tree parent ON t.parent_id = parent.id
          CROSS JOIN args a WHERE t.workspace_id = a.workspace_id
        ), terms AS MATERIALIZED (
          SELECT normalized.term, raw.ordinal
          FROM args a CROSS JOIN LATERAL unnest(a.raw_terms) WITH ORDINALITY AS raw(term, ordinal)
          CROSS JOIN LATERAL (SELECT translate(normalize(lower(raw.term COLLATE pg_catalog.pg_unicode_fast), NFD), a.marks, '') COLLATE "C" AS term) normalized
          WHERE normalized.term <> ''
        ), candidates AS MATERIALIZED (
          SELECT d.id, d.title, d.file_name, d.document_date
          FROM minidocs.documents d CROSS JOIN args a
          WHERE d.workspace_id = a.workspace_id AND d.deleted_at IS NULL AND d.availability <> 'delete_pending'
            AND (a.topic_id IS NULL OR d.topic_id IN (SELECT id FROM topic_tree))
            AND (a.from_date IS NULL OR d.document_date >= a.from_date)
            AND (a.to_date IS NULL OR d.document_date <= a.to_date)
            AND NOT EXISTS (
              SELECT 1 FROM unnest(a.tags) required(tag_id)
              WHERE NOT EXISTS (SELECT 1 FROM minidocs.document_tags link
                WHERE link.workspace_id = a.workspace_id AND link.document_id = d.id AND link.tag_id = required.tag_id)
            )
        ), scored AS (
          SELECT d.id, d.title, d.document_date, matches.score, matches.hit_page, matches.hit_term
          FROM candidates d CROSS JOIN args a
          CROSS JOIN LATERAL (
            SELECT translate(normalize(lower((d.title || ' ' || coalesce(d.file_name, '')) COLLATE pg_catalog.pg_unicode_fast), NFD), a.marks, '') COLLATE "C" AS title
          ) normalized
          CROSS JOIN LATERAL (
            WITH pages AS MATERIALIZED (
              SELECT p.page_no,
                translate(normalize(lower(p.text COLLATE pg_catalog.pg_unicode_fast), NFD), a.marks, '') COLLATE "C" AS text
              FROM minidocs.transcript_pages p
              WHERE a.mode = 'full' AND p.workspace_id = a.workspace_id AND p.document_id = d.id
            )
            SELECT coalesce(sum(m.score), 0)::bigint AS score,
              (array_agg(m.first_page ORDER BY m.ordinal) FILTER (WHERE m.first_page IS NOT NULL))[1] AS hit_page,
              (array_agg(m.term ORDER BY m.ordinal) FILTER (WHERE m.first_page IS NOT NULL))[1] AS hit_term
            FROM (
              SELECT t.ordinal, t.term, hits.first_page,
                (CASE WHEN strpos(normalized.title, t.term) > 0 THEN 10 ELSE 0 END) + coalesce(hits.occurrences, 0) AS score
              FROM terms t
              CROSS JOIN LATERAL (
                SELECT min(p.page_no) AS first_page,
                  sum((char_length(p.text) - char_length(replace(p.text, t.term, ''))) / char_length(t.term)) AS occurrences
                FROM pages p WHERE strpos(p.text, t.term) > 0
              ) hits
            ) m
            HAVING count(*) FILTER (WHERE m.score = 0) = 0
          ) matches
        )
        SELECT s.id AS "Id", s.score AS "Score", ARRAY(SELECT term FROM terms ORDER BY ordinal) AS "Terms",
          s.hit_page AS "HitPage", s.hit_term AS "HitTerm"
        FROM scored s CROSS JOIN args a
        WHERE a.after_id IS NULL OR CASE a.sort
          WHEN 'relevance' THEN s.score < a.after_score OR (s.score = a.after_score AND s.id > a.after_id)
          WHEN 'title' THEN s.title COLLATE "de-x-icu" > a.after_title COLLATE "de-x-icu"
            OR (s.title COLLATE "de-x-icu" = a.after_title COLLATE "de-x-icu" AND s.id > a.after_id)
          WHEN 'date-asc' THEN CASE WHEN a.after_date IS NULL
            THEN s.document_date IS NOT NULL OR (s.document_date IS NULL AND s.id > a.after_id)
            ELSE s.document_date > a.after_date OR (s.document_date = a.after_date AND s.id > a.after_id) END
          ELSE CASE WHEN a.after_date IS NULL THEN s.document_date IS NULL AND s.id > a.after_id
            ELSE s.document_date IS NULL OR s.document_date < a.after_date OR (s.document_date = a.after_date AND s.id > a.after_id) END
          END
        ORDER BY CASE WHEN a.sort = 'relevance' THEN s.score END DESC,
          (CASE WHEN a.sort = 'title' THEN s.title END) COLLATE "de-x-icu",
          CASE WHEN a.sort = 'date-asc' THEN s.document_date END ASC NULLS FIRST,
          CASE WHEN a.sort = 'date-desc' THEN s.document_date END DESC NULLS LAST,
          s.id
        LIMIT {limit + 1}
        """).ToListAsync(ct);
    if (rows.Count == 0)
    {
      await tx.CommitAsync(ct);
      return [];
    }
    var ids = rows.Select(row => row.Id).ToArray();
    var documents = await WorkspaceDocumentWriteStore.WithTags(db,
        WorkspaceDocumentWriteStore.Visible(db).Where(row => ids.Contains(row.Id))).ToListAsync(ct);
    var byId = documents.ToDictionary(document => document.Row.Id);
    // A missing ID here means the two isolation boundaries disagree. Fail closed, rather than
    // returning an inconsistent result or silently generating a cursor from the wrong row.
    var result = rows.Select(row => new WorkspaceSearchMatch(byId[row.Id], row.Score, row.Terms, row.HitPage, row.HitTerm)).ToArray();
    await tx.CommitAsync(ct);
    return result;
  }
}
