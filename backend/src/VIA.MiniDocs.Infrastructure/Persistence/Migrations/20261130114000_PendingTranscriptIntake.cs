using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace VIA.MiniDocs.Infrastructure.Persistence.Migrations;

[DbContext(typeof(MiniDocsDbContext))]
[Migration("20261130114000_PendingTranscriptIntake")]
public sealed class PendingTranscriptIntake : Migration
{
  protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.Sql("""
      -- Only the non-login command owner receives column-limited insertion rights.
      DO $$
      BEGIN
        IF to_regrole('minidocs_command_owner') IS NOT NULL THEN
          GRANT CREATE ON SCHEMA minidocs TO minidocs_command_owner;
          GRANT INSERT (id, workspace_id, file_name, source_name, meta_date, meta_topic, meta_title, meta_tags,
            imported_at, status) ON minidocs.pending_transcripts TO minidocs_command_owner;
          GRANT INSERT (workspace_id, pending_id, page_no, text) ON minidocs.pending_transcript_pages TO minidocs_command_owner;
          SET ROLE minidocs_command_owner;
        END IF;
      END;
      $$;

      CREATE FUNCTION minidocs.command_d7_create_pending(p_workspace uuid, p_id uuid, p_file text,
          p_source text, p_date text, p_topic text, p_title text, p_tags text, p_numbers integer[], p_texts text[])
      RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
      BEGIN
        PERFORM minidocs.require_command_argument(array_position(ARRAY[p_workspace, p_id], NULL::uuid) IS NULL
          AND array_position(ARRAY[p_workspace, p_id], '00000000-0000-0000-0000-000000000000'::uuid) IS NULL, 'id');
        IF p_file IS NULL OR char_length(p_file) NOT BETWEEN 1 AND 255 OR lower(right(p_file, 4)) <> '.pdf'
           OR p_numbers IS NULL OR p_texts IS NULL OR cardinality(p_numbers) NOT BETWEEN 1 AND 10000
           OR cardinality(p_numbers) <> cardinality(p_texts)
           OR array_ndims(p_numbers) <> 1 OR array_ndims(p_texts) <> 1
           OR EXISTS (SELECT 1 FROM unnest(p_numbers, p_texts) AS v(n, t)
                WHERE n IS NULL OR n < 1 OR t IS NULL OR octet_length(t) > 1048576)
           OR (SELECT count(DISTINCT n) FROM unnest(p_numbers) AS v(n)) <> cardinality(p_numbers)
           OR (SELECT coalesce(sum(octet_length(t)::bigint), 0) FROM unnest(p_texts) AS v(t))
                + octet_length(p_file) + coalesce(octet_length(p_source), 0)
                + coalesce(octet_length(p_date), 0) + coalesce(octet_length(p_topic), 0)
                + coalesce(octet_length(p_title), 0) + coalesce(octet_length(p_tags), 0) > 10485760
        THEN RAISE EXCEPTION USING ERRCODE = '22023', CONSTRAINT = 'ck_command_argument', MESSAGE = 'Invalid pending transcript'; END IF;
        IF NOT minidocs.command_d6_lock(p_workspace) THEN RETURN false; END IF;
        INSERT INTO minidocs.pending_transcripts(id, workspace_id, file_name, source_name, meta_date,
            meta_topic, meta_title, meta_tags, imported_at, status)
        VALUES (p_id, p_workspace, p_file, p_source, p_date, p_topic, p_title, p_tags, clock_timestamp(), 'pending')
        ON CONFLICT (id) DO NOTHING;
        IF NOT FOUND THEN RETURN false; END IF;
        INSERT INTO minidocs.pending_transcript_pages(workspace_id, pending_id, page_no, text)
        SELECT p_workspace, p_id, n, t FROM unnest(p_numbers, p_texts) AS v(n, t);
        RETURN true;
      END;
      $$;

      CREATE FUNCTION minidocs.command_d7_discard_pending(p_workspace uuid, p_id uuid, p_version bigint)
      RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
      BEGIN
        PERFORM minidocs.require_command_argument(array_position(ARRAY[p_workspace, p_id], NULL::uuid) IS NULL
          AND array_position(ARRAY[p_workspace, p_id], '00000000-0000-0000-0000-000000000000'::uuid) IS NULL, 'id');
        PERFORM minidocs.require_command_argument(p_version > 0, 'version');
        IF NOT minidocs.command_d6_lock(p_workspace) THEN RETURN false; END IF;
        PERFORM 1 FROM minidocs.pending_transcripts WHERE workspace_id = p_workspace AND id = p_id
          AND version = p_version AND status = 'pending' FOR UPDATE;
        IF NOT FOUND THEN RETURN false; END IF;
        DELETE FROM minidocs.pending_transcript_pages WHERE workspace_id = p_workspace AND pending_id = p_id;
        UPDATE minidocs.pending_transcripts SET status = 'discarded', version = version + 1, updated_at = clock_timestamp(),
          source_name = NULL, meta_date = NULL, meta_topic = NULL, meta_title = NULL, meta_tags = NULL
        WHERE workspace_id = p_workspace AND id = p_id;
        IF NOT FOUND THEN RAISE EXCEPTION 'Pending transcript changed during discard'; END IF;
        RETURN true;
      END;
      $$;

      REVOKE ALL ON FUNCTION minidocs.command_d7_create_pending(uuid, uuid, text, text, text, text, text, text, integer[], text[]),
        minidocs.command_d7_discard_pending(uuid, uuid, bigint) FROM PUBLIC;
      DO $$
      BEGIN
        IF to_regrole('minidocs_runtime') IS NOT NULL THEN
          GRANT EXECUTE ON FUNCTION minidocs.command_d7_create_pending(uuid, uuid, text, text, text, text, text, text, integer[], text[]),
            minidocs.command_d7_discard_pending(uuid, uuid, bigint) TO minidocs_runtime;
        END IF;
      END;
      $$;
      RESET ROLE;
      DO $$
      BEGIN
        IF to_regrole('minidocs_command_owner') IS NOT NULL THEN
          REVOKE CREATE ON SCHEMA minidocs FROM minidocs_command_owner;
        END IF;
      END;
      $$;
      """);

  protected override void Down(MigrationBuilder migrationBuilder) =>
      throw new NotSupportedException("Restore the verified pre-upgrade backup with writes stopped.");
}
