import { formatUi } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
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
  const { t } = useLocale();
  const [selection, setSelection] = useState<string[]>([]);
  const [confirmation, setConfirmation] = useState<string[] | null>(null);
  const [notice, setNotice] = useState<{ count: number; purge: boolean } | null>(null);
  const selected = selection.filter((id) => documents.some((doc) => doc.id === id));
  const confirm = (open: boolean) => {
    setConfirmation(open ? selected : null);
    onConfirmChange(open);
  };
  const apply = (ids: string[], purge: boolean) => {
    if (!ids.length || ids.length > trashActionLimit) return;
    if (purge) onPurge(ids);
    else onRestore(ids);
    setNotice({ count: ids.length, purge });
    confirm(false);
    setSelection([]);
  };
  return (
    <TrashView
      rows={documents}
      selected={selected}
      eligibleCount={selected.length}
      confirm={confirmation !== null}
      notice={notice ? formatUi(t(notice.purge ? (notice.count === 1 ? 'imports.purged_one' : 'imports.purged_many') : (notice.count === 1 ? 'imports.restored_one' : 'imports.restored_many')), { count: notice.count }) : ''}
      onSelect={setSelection}
      onConfirm={confirm}
      onClose={onClose}
      onRestore={() => apply(selected, false)}
      onPurge={() => confirmation && apply(confirmation, true)}
    />
  );
}
