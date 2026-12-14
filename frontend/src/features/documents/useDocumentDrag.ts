import { operationText } from '../localization/operationText';
import { useEffect, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import type { Topic } from '../topics/topic.types';
import type { DocumentWorkspace } from './useDocumentWorkspace';
import { canMoveDocuments } from './documentOperations';
import { documentActionLimit, documentLimitMessage } from './documentBatchPolicy';
const mime = 'application/x-minidoc-docs';
/** Internal session only; payload must exactly match the locally recorded document IDs. */
export function useDocumentDrag(
  workspace: DocumentWorkspace,
  topics: readonly Topic[],
  cancelTopicDrag: () => void,
  onMoved: (id: string) => void,
  navigationRevision?: { readonly current: number },
  requireTrashVersion = true,
) {
  const session = useRef<readonly string[] | null>(null);
  const versions = useRef<ReadonlyMap<string, string>>(new Map());
  const [target, setTarget] = useState<string | null>(null);
  const [trashTarget, setTrashTarget] = useState(false);
  const canDropTrash = (transfer: DataTransfer, enabled: boolean) => {
    const ids = session.current;
    const types = Array.from(transfer.types ?? []);
    return (
      enabled &&
      !!ids?.length &&
      ids.length <= documentActionLimit &&
      types.includes(mime) &&
      !types.includes('Files') &&
      !types.includes('application/x-minidoc-topic') &&
      ids.every(
        (id) =>
          workspace.visible.some((doc) => doc.id === id) &&
          (!requireTrashVersion || !!versions.current.get(id)),
      )
    );
  };
  function clear() {
    session.current = null;
    versions.current = new Map();
    setTarget(null);
    setTrashTarget(false);
  }
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') clear();
    };
    const start = () => clear();
    document.addEventListener('dragstart', start, true);
    document.addEventListener('drop', clear);
    document.addEventListener('dragend', clear);
    document.addEventListener('keydown', escape);
    window.addEventListener('blur', clear);
    return () => {
      session.current = null;
      document.removeEventListener('dragstart', start, true);
      document.removeEventListener('drop', clear);
      document.removeEventListener('dragend', clear);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('blur', clear);
    };
  }, []);
  return {
    cancel: clear,
    target,
    trashTarget,
    start(id: string, transfer: DataTransfer) {
      cancelTopicDrag();
      const ids = workspace.selected.includes(id) ? workspace.selected : [id];
      if (!workspace.visible.some((doc) => doc.id === id)) return false;
      if (ids.length > documentActionLimit) {
        clear();
        workspace.setMessage(documentLimitMessage);
        transfer.effectAllowed = 'none';
        return false;
      }
      const blocked = workspace.moveBlockReason();
      if (blocked) {
        clear();
        workspace.setMessage(blocked);
        transfer.effectAllowed = 'none';
        return false;
      }
      if (!workspace.selected.includes(id)) workspace.select(id, {});
      session.current = ids;
      versions.current = new Map(
        workspace.documents
          .filter((doc) => ids.includes(doc.id))
          .map((doc) => [doc.id, doc.etag ?? '']),
      );
      setTarget(null);
      setTrashTarget(false);
      transfer.setData(mime, JSON.stringify(ids));
      transfer.effectAllowed = 'move';
      return true;
    },
    handles(transfer: DataTransfer) {
      return session.current !== null || Array.from(transfer.types ?? []).includes(mime);
    },
    over(id: string) {
      setTrashTarget(false);
      const valid =
        !!session.current && canMoveDocuments(workspace.documents, topics, session.current, id);
      const blocked = valid ? workspace.moveBlockReason() : '';
      if (blocked && workspace.message !== blocked) workspace.setMessage(blocked);
      setTarget(valid && !blocked ? id : null);
      return valid && !blocked;
    },
    overTrash(transfer: DataTransfer, enabled: boolean) {
      const valid = canDropTrash(transfer, enabled);
      setTarget(null);
      setTrashTarget(valid);
      return valid;
    },
    leaveTrash(event: DragEvent<HTMLElement>) {
      if (
        !(event.relatedTarget instanceof Node) ||
        !event.currentTarget.contains(event.relatedTarget)
      )
        setTrashTarget(false);
    },
    dropTrash(
      transfer: DataTransfer,
      enabled: boolean,
      move: (items: { id: string; etag?: string }[]) => void,
    ) {
      const ids = session.current;
      const valid =
        canDropTrash(transfer, enabled) &&
        ids !== null &&
        transfer.getData(mime) === JSON.stringify(ids) &&
        !transfer.getData('application/x-minidoc-topic');
      session.current = null;
      setTarget(null);
      setTrashTarget(false);
      if (!valid || !ids) return false;
      move(ids.map((id) => ({ id, etag: versions.current.get(id) || undefined })));
      return true;
    },
    leave(id: string, event: DragEvent<HTMLElement>) {
      if (
        !(event.relatedTarget instanceof Node) ||
        !event.currentTarget.contains(event.relatedTarget)
      )
        setTarget((current) => (current === id ? null : current));
    },
    drop(id: string, transfer: DataTransfer) {
      const ids = session.current;
      session.current = null;
      setTarget(null);
      setTrashTarget(false);
      if (
        !ids ||
        transfer.getData(mime) !== JSON.stringify(ids) ||
        transfer.getData('application/x-minidoc-topic') ||
        !canMoveDocuments(workspace.documents, topics, ids, id)
      ) {
        workspace.setMessage(operationText('operation.documents_cannot_be_moved_there'));
        return false;
      }
      // Hover feedback is not an authorization: a write may have started since dragover.
      const blocked = workspace.moveBlockReason();
      if (blocked) {
        workspace.setMessage(blocked);
        return false;
      }
      const changed = workspace.documents.some(
        (document) => ids.includes(document.id) && document.topicId !== id,
      );
      const revision = navigationRevision?.current;
      if (changed) workspace.setMessage('');
      const result = workspace.move(ids, id, versions.current);
      if (result)
        void result.then((moved) => {
          // A committed write with a failed reload must not navigate using a stale snapshot.
          if (
            moved &&
            changed &&
            revision === navigationRevision?.current &&
            !workspace.moveBlockReason()
          )
            onMoved(id);
        });
      else if (changed) onMoved(id);
      return changed;
    },
  };
}
export type DocumentDrag = ReturnType<typeof useDocumentDrag>;
