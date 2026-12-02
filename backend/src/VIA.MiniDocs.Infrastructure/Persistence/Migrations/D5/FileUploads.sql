ALTER TABLE minidocs.file_operations ADD COLUMN request_metadata_hash bytea;
ALTER TABLE minidocs.file_operations ADD CONSTRAINT ck_d5_request_metadata_hash
  CHECK (request_metadata_hash IS NULL OR (kind = 'upload' AND octet_length(request_metadata_hash) = 32));

DO $$
BEGIN
  IF to_regrole('minidocs_command_owner') IS NOT NULL THEN
    GRANT CREATE ON SCHEMA minidocs TO minidocs_command_owner;
    SET ROLE minidocs_command_owner;
  END IF;
END;
$$;

CREATE FUNCTION minidocs.guard_d5_upload_dispatch()
RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF NEW.kind = 'upload' AND NEW.state = 'in_flight' AND OLD.state IS DISTINCT FROM NEW.state THEN
    IF NOT minidocs.lock_workspace(NEW.workspace_id) THEN
      RAISE EXCEPTION USING ERRCODE = '23514', CONSTRAINT = 'ck_d5_upload_workspace',
        MESSAGE = 'Upload workspace is unavailable';
    END IF;
    IF EXISTS (SELECT 1 FROM minidocs.file_operations
        WHERE workspace_id = NEW.workspace_id AND kind = 'upload' AND id <> NEW.id
          AND state IN ('in_flight', 'remote_known', 'unknown')) THEN
      RAISE EXCEPTION USING ERRCODE = '23514', CONSTRAINT = 'ck_d5_upload_uncertain',
        MESSAGE = 'A workspace upload is unresolved';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION minidocs.guard_d5_upload_dispatch() FROM PUBLIC;
DO $$
BEGIN
  IF to_regrole('minidocs_migrator') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION minidocs.guard_d5_upload_dispatch() TO minidocs_migrator;
  END IF;
END;
$$;
RESET ROLE;
CREATE TRIGGER guard_d5_upload_dispatch BEFORE UPDATE OF state ON minidocs.file_operations
  FOR EACH ROW EXECUTE FUNCTION minidocs.guard_d5_upload_dispatch();
DO $$
BEGIN
  IF to_regrole('minidocs_command_owner') IS NOT NULL THEN
    SET ROLE minidocs_command_owner;
  END IF;
END;
$$;
DO $$
BEGIN
  IF to_regrole('minidocs_migrator') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION minidocs.guard_d5_upload_dispatch() FROM minidocs_migrator;
  END IF;
END;
$$;

CREATE FUNCTION minidocs.command_d5_reserve_upload(p_workspace uuid, p_document uuid, p_topic uuid,
    p_operation uuid, p_request uuid, p_title text, p_kind text, p_file_name text, p_date date, p_metadata_hash bytea)
RETURNS smallint LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  PERFORM minidocs.require_command_argument(p_metadata_hash IS NOT NULL AND octet_length(p_metadata_hash) = 32, 'metadataHash');
  PERFORM minidocs.require_command_argument(p_file_name IS NOT NULL AND char_length(p_file_name) BETWEEN 1 AND 255
      AND p_file_name NOT IN ('.', '..') AND position('/' IN p_file_name) = 0
      AND position(chr(92) IN p_file_name) = 0 AND position(':' IN p_file_name) = 0, 'fileName');
  IF NOT minidocs.lock_workspace(p_workspace) OR NOT minidocs.workspace_accepts_new_work(p_workspace)
    THEN RETURN 0; END IF;
  IF EXISTS (SELECT 1 FROM minidocs.file_operations WHERE workspace_id = p_workspace AND request_id = p_request)
     OR EXISTS (SELECT 1 FROM minidocs.upload_request_tombstones WHERE workspace_id = p_workspace AND request_id = p_request)
    THEN RETURN 0; END IF;
  -- A dispatched upload can become uncertain before its owner observes that fact.
  -- Serialize new dispatches with all in-flight, unknown and not-yet-completed remote results.
  IF EXISTS (SELECT 1 FROM minidocs.file_operations
      WHERE workspace_id = p_workspace AND kind = 'upload'
        AND state IN ('in_flight', 'remote_known', 'unknown')) THEN RETURN 2; END IF;
  IF NOT minidocs.command_reserve_upload(p_workspace, p_document, p_topic,
      p_operation, p_request, p_title, p_kind) THEN RETURN 0; END IF;
  UPDATE minidocs.file_operations SET request_metadata_hash = p_metadata_hash
  WHERE workspace_id = p_workspace AND id = p_operation AND state = 'prepared';
  IF NOT FOUND THEN RAISE EXCEPTION 'Reserved upload operation disappeared'; END IF;
  UPDATE minidocs.documents SET file_name = p_file_name, document_date = p_date
  WHERE workspace_id = p_workspace AND id = p_document AND version = 1
      AND availability = 'pending_upload';
  IF NOT FOUND THEN RAISE EXCEPTION 'Reserved upload disappeared'; END IF;
  RETURN 1;
END;
$$;
REVOKE ALL ON FUNCTION minidocs.command_d5_reserve_upload(uuid, uuid, uuid, uuid, uuid, text, text, text, date, bytea) FROM PUBLIC;
DO $$
BEGIN
  IF to_regrole('minidocs_runtime') IS NOT NULL THEN
    GRANT EXECUTE ON FUNCTION minidocs.command_d5_reserve_upload(uuid, uuid, uuid, uuid, uuid, text, text, text, date, bytea) TO minidocs_runtime;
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
