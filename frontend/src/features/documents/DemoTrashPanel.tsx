import { useState } from 'react';
import type { DocumentSummary } from './document.types';
import { TrashView } from './TrashView';
import { trashActionLimit } from './trashPolicy';

export function DemoTrashPanel({
  documents,
  onClose,
  onConfirmChange,
  onRestore,
  onPurge,
}: {
  documents: readonly DocumentSummary[];
  onClose: () => void;
  onConfirmChange: (open: boolean) => void;
  onRestore: (ids: string[]) => void;
  onPurge: (ids: string[]) => void;
}) {
  const [selection, setSelection] = useState<string[]>([]);
  const [confirmation, setConfirmation] = useState<string[] | null>(null);
  const [notice, setNotice] = useState('');
  const selected = selection.filter((id) => documents.some((doc) => doc.id === id));
  const confirm = (open: boolean) => {
    setConfirmation(open ? selected : null);
    onConfirmChange(open);
  };
  const apply = (ids: string[], purge: boolean) => {
    if (!ids.length || ids.length > trashActionLimit) return;
    if (purge) onPurge(ids);
    else onRestore(ids);
    setNotice(
      `${ids.length} Dokument${ids.length === 1 ? '' : 'e'} ${purge ? 'endgültig gelöscht' : 'wiederhergestellt'}.`,
    );
    confirm(false);
    setSelection([]);
  };
  return (
    <TrashView
      rows={documents}
      selected={selected}
      eligibleCount={selected.length}
      confirm={confirmation !== null}
      notice={notice}
      onSelect={setSelection}
      onConfirm={confirm}
      onClose={onClose}
      onRestore={() => apply(selected, false)}
      onPurge={() => confirmation && apply(confirmation, true)}
    />
  );
}
