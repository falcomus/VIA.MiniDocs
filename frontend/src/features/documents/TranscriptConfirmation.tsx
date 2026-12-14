import { useLocale } from '../localization/useLocale';
import { useId, useLayoutEffect, useRef } from 'react';
import styles from './PendingTranscriptDialog.module.css';

export function TranscriptConfirmation({
  text,
  action,
  confirm,
  cancel,
}: {
  text: string;
  action: string;
  confirm: () => void;
  cancel: () => void;
}) {
  const { t } = useLocale();
  const label = useId();
  const cancelButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const previous = document.activeElement;
    const dialog = cancelButton.current?.closest<HTMLElement>('[role="dialog"]');
    cancelButton.current?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
      else if (dialog?.isConnected) dialog.focus();
    };
  }, []);
  return (
    <div
      role="group"
      aria-labelledby={label}
      className={styles.confirm}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          cancel();
        }
      }}
    >
      <p id={label}>{text}</p>
      <button type="button" ref={cancelButton} onClick={cancel}>
        {t('workspace.cancel')}
      </button>
      <button type="button" className={styles.destructive} onClick={confirm}>
        {action}
      </button>
    </div>
  );
}
