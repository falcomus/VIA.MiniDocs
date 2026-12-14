import { formatUi, type MessageKey } from '../localization/messages';
import { useLocale } from '../localization/useLocale';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import type { DocumentSummary } from './document.types';
import { defaultTagColor, tagPalette, type TagDefinition } from './tags';
import { validateTagKey } from './tagOperations';
import { documentActionLimit, documentBatchErrorKey } from './documentBatchPolicy';
import { TagChips } from './TagChips';
import styles from './TagDialog.module.css';

const paletteLabels = {
  'Grün': 'viewer.color_green',
  'Ocker': 'viewer.color_ochre',
  'Rot': 'viewer.color_red',
  'Blau': 'viewer.color_blue',
  'Petrol': 'viewer.color_teal',
  'Violett': 'viewer.color_purple',
  'Pink': 'viewer.color_pink',
  'Schiefer': 'viewer.color_slate',
  'Braun': 'viewer.color_brown',
  'Smaragd': 'viewer.color_emerald',
  'Dunkelblau': 'viewer.color_dark_blue',
  'Orange': 'viewer.color_orange',
} as const satisfies Record<(typeof tagPalette)[number]['name'], MessageKey>;

type DialogState = { kind: 'picker'; ids: readonly string[] } | { kind: 'manage' };
function MixedCheckbox({
  checked,
  mixed,
  onChange,
  label,
  disabled,
}: {
  readonly checked: boolean;
  readonly mixed: boolean;
  readonly onChange: () => void;
  readonly label: string;
  readonly disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed;
  }, [mixed]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      aria-label={label}
      onChange={onChange}
      disabled={disabled}
    />
  );
}
export function TagDialog({
  dialog,
  tags,
  documents,
  visibleIds,
  onAssign,
  onSave,
  onDelete,
  onManage,
  onClose,
  mutationError,
  onReload,
}: {
  readonly dialog: DialogState;
  readonly tags: readonly TagDefinition[];
  readonly documents: readonly DocumentSummary[];
  readonly visibleIds: readonly string[];
  readonly onAssign: (
    ids: readonly string[],
    id: string,
    on: boolean,
  ) => void | Promise<boolean | null>;
  readonly onSave: (
    tag: TagDefinition,
    mode: 'create' | 'update',
    selected?: readonly DocumentSummary[],
  ) => void | Promise<boolean | 'assignment_unconfirmed' | null>;
  readonly onDelete: (id: string, expectedEtag?: string) => void | Promise<boolean | null>;
  readonly onManage: () => void;
  readonly onClose: () => void;
  readonly mutationError?: string;
  readonly onReload?: () => Promise<void>;
}) {
  const { t } = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [assignment, setAssignment] = useState<readonly DocumentSummary[]>();
  const [editVersion, setEditVersion] = useState<string>();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(() => defaultTagColor(tags.length));
  const [error, setError] = useState<MessageKey | ''>('');
  const [confirm, setConfirm] = useState<TagDefinition | null>(null);
  const [notice, setNotice] = useState<MessageKey | ''>('');
  const pendingRef = useRef(false);
  const [pending, setPending] = useState(false);
  function after(
    action: () => void | Promise<boolean | 'assignment_unconfirmed' | null>,
    success: (result: true | 'assignment_unconfirmed') => void,
  ) {
    if (pendingRef.current) return;
    setNotice('');
    setError('');
    const result = action();
    if (!result) {
      success(true);
      return;
    }
    pendingRef.current = true;
    setPending(true);
    void result
      .then((confirmed) => {
        if (confirmed) success(confirmed);
      })
      .catch(() => setError('viewer.the_action_could_not_be_confirmed'))
      .finally(() => {
        pendingRef.current = false;
        setPending(false);
      });
  }
  const done = useRef<HTMLButtonElement>(null);
  const cancelDelete = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button, input')?.focus();
  }, []);
  useEffect(() => {
    if (pending) ref.current?.focus();
    else if (confirm) cancelDelete.current?.focus();
    else if (document.activeElement === ref.current || document.activeElement === document.body)
      (editing ? ref.current?.querySelector<HTMLElement>('form input') : done.current)?.focus();
  }, [pending, editing, confirm]);
  const chosen =
    dialog.kind === 'picker'
      ? documents.filter((doc) => dialog.ids.includes(doc.id) && visibleIds.includes(doc.id))
      : [];
  const tooMany = dialog.kind === 'picker' && dialog.ids.length > documentActionLimit;
  const edit = (tag?: TagDefinition) => {
    if (tooMany) return;
    setEditing(tag?.id ?? 'new');
    setAssignment(dialog.kind === 'picker' ? chosen : undefined);
    setEditVersion(tag?.etag);
    setConfirm(null);
    setName(tag?.name ?? '');
    setDescription(tag?.description ?? '');
    setColor(tag?.color ?? defaultTagColor(tags.length));
    setError('');
  };
  const save = () => {
    if (!editing || pendingRef.current) return;
    const batchProblem = assignment ? documentBatchErrorKey(assignment.length) : '';
    if (tooMany || batchProblem) {
      setError(tooMany ? 'workspace.selection_limit' : batchProblem);
      return;
    }
    const value = { name: name.trim(), description: description.trim(), color };
    const problem = validateTagKey(value, tags, editing ?? undefined);
    if (problem) {
      setError(problem);
      return;
    }
    const mode = editing === 'new' ? 'create' : 'update';
    const tag = {
      ...value,
      id: mode === 'create' ? `tag-${crypto.randomUUID()}` : editing,
      etag: editVersion,
    };
    after(
      () => (assignment ? onSave(tag, mode, assignment) : onSave(tag, mode)),
      (result) => {
        setEditing(null);
        setError(
          result === 'assignment_unconfirmed'
            ? 'viewer.tag_created_assignment_could_not_be_confirmed'
            : '',
        );
        if (result === true)
          setNotice(assignment ? 'viewer.tag_created_and_assigned' : 'viewer.tag_saved');
        done.current?.focus();
      },
    );
  };
  function cancelEdit() {
    setEditing(null);
    setError('');
    ref.current?.focus();
  }
  const form = editing && (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <label>
        {t('workspace.name')}
        <input
          disabled={pending}
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label>
        {t('viewer.description')}
        <input
          disabled={pending}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </label>
      <fieldset className={styles.palette}>
        <legend>{t('viewer.preset_colors')}</legend>
        <div className={styles.swatches}>
          {tagPalette.map((choice) => (
            <button
              key={choice.color}
              type="button"
              disabled={pending}
              aria-pressed={color.toLowerCase() === choice.color}
              onClick={() => setColor(choice.color)}
            >
              <span aria-hidden="true" style={{ backgroundColor: choice.color }} />
              {t(paletteLabels[choice.name])}
            </button>
          ))}
        </div>
      </fieldset>
      <label>
        {t('viewer.color')}
        <input
          type="color"
          disabled={pending}
          value={color}
          onChange={(event) => setColor(event.target.value)}
        />
      </label>
      {error && <p role="alert">{formatUi(t(error), { count: documentActionLimit })}</p>}
      <div className={styles.actions}>
        <button disabled={pending} type="button" onClick={cancelEdit}>
          {t('workspace.cancel')}
        </button>{' '}
        <button className={styles.primary} disabled={pending} type="submit">
          {t('viewer.save')}
        </button>
      </div>
    </form>
  );
  return (
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (!pendingRef.current && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        className={`${styles.dialog} ${editing ? styles.editDialog : ''}`}
        role="dialog"
        aria-modal="true"
        aria-busy={pending}
        tabIndex={-1}
        aria-labelledby="tag-dialog-title"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            if (pendingRef.current) return;
            if (confirm) setConfirm(null);
            else if (editing) cancelEdit();
            else onClose();
          }
          if (event.key === 'Tab') {
            if (pendingRef.current) {
              event.preventDefault();
              return;
            }
            const controls = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>(
                'input:not(:disabled), button:not(:disabled)',
              ),
            );
            if (event.shiftKey && document.activeElement === controls[0]) {
              event.preventDefault();
              controls.at(-1)?.focus();
            } else if (!event.shiftKey && document.activeElement === controls.at(-1)) {
              event.preventDefault();
              controls[0]?.focus();
            }
          }
        }}
      >
        <h2 id="tag-dialog-title">
          {editing
            ? editing === 'new'
              ? t('viewer.new_tag')
              : t('viewer.edit_tag')
            : dialog.kind === 'manage'
              ? t('settings.manageTags')
              : formatUi(t(chosen.length === 1 ? 'viewer.tags_one' : 'viewer.tags_many'), { count: chosen.length })}
        </h2>
        <span role="status" aria-live="polite">
          {notice && t(notice)}
        </span>
        {mutationError && (
          <p role="alert">
            {mutationError}{' '}
            {onReload && (
              <button
                disabled={pending}
                onClick={() =>
                  after(
                    async () => {
                      await onReload();
                      return false;
                    },
                    () => {},
                  )
                }
              >
                {t('workspace.reload')}
              </button>
            )}
          </p>
        )}
        {tooMany && <p role="alert">{formatUi(t('workspace.selection_limit'), { count: documentActionLimit })}</p>}
        {error && !editing && <p role="alert">{formatUi(t(error), { count: documentActionLimit })}</p>}
        {dialog.kind === 'picker' && !editing ? (
          <>
            <p>{t('viewer.click_to_toggle_the_tag_for_all_visible_selected_documents')}</p>
            <div className={styles.picker}>
              {tags.map((tag) => {
                const count = chosen.filter((doc) => doc.tagIds?.includes(tag.id)).length;
                return (
                  <label key={tag.id}>
                    <MixedCheckbox
                      label={tag.name}
                      disabled={pending || tooMany || !chosen.length}
                      checked={chosen.length > 0 && count === chosen.length}
                      mixed={count > 0 && count < chosen.length}
                      onChange={() => {
                        if (tooMany || !chosen.length) return;
                        after(
                          () =>
                            onAssign(
                              chosen.map((doc) => doc.id),
                              tag.id,
                              count !== chosen.length,
                            ),
                          () => setNotice('viewer.tag_assignment_updated'),
                        );
                      }}
                    />
                    <TagChips ids={[tag.id]} tags={tags} />
                  </label>
                );
              })}
            </div>
            {!chosen.length && (
              <p role="status">{t('viewer.none_of_the_selected_documents_are_still_visible')}</p>
            )}
            <div className={styles.actions}>
              <button
                className={styles.addFirst}
                disabled={pending || tooMany || !chosen.length}
                onClick={() => edit()}
              >
                {t('viewer.add_new_tag')}
              </button>
              <button disabled={pending} onClick={onManage}>
                {t('viewer.manage_tags_ellipsis')}
              </button>
              <button className={styles.primary} ref={done} disabled={pending} onClick={onClose}>
                {t('viewer.done')}
              </button>
            </div>
          </>
        ) : dialog.kind === 'manage' && !editing ? (
          <>
            <p>{t('viewer.tags_appear_on_documents_changes_take_effect_immediately')}</p>
            <button disabled={pending || !!confirm} className={styles.add} onClick={() => edit()}>
              <Icon name="plus" />{' '}{t('viewer.new_tag')}
            </button>
            <div className={styles.tableViewport}>
              <table className={styles.table} aria-label={t('settings.manageTags')}>
                <thead>
                  <tr>
                    <th scope="col">{t('viewer.color')}</th>
                    <th scope="col">{t('workspace.name')}</th>
                    <th scope="col">{t('viewer.description')}</th>
                    <th scope="col">{t('workspace.preview')}</th>
                    <th scope="col">{t('viewer.docs')}</th>
                    <th scope="col">{t('workspace.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {tags.map((tag) => (
                    <tr key={tag.id}>
                      <td>
                        <span
                          className={styles.colorDot}
                          style={{ backgroundColor: tag.color }}
                          title={tag.color}
                        />
                      </td>
                      <td>{tag.name}</td>
                      <td>{tag.description}</td>
                      <td>
                        <TagChips ids={[tag.id]} tags={tags} />
                      </td>
                      <td>{documents.filter((doc) => doc.tagIds?.includes(tag.id)).length}</td>
                      <td>
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            disabled={pending || !!confirm}
                            onClick={() => edit(tag)}
                            aria-label={formatUi(t('viewer.edit_tag_named'), { name: tag.name })}
                            title={formatUi(t('viewer.edit_tag_named'), { name: tag.name })}
                          >
                            <Icon name="edit" />
                          </button>
                          <button
                            type="button"
                            className={styles.danger}
                            disabled={pending || !!confirm}
                            onClick={() => setConfirm(tag)}
                            aria-label={formatUi(t('viewer.delete_tag_named'), { name: tag.name })}
                            title={formatUi(t('viewer.delete_tag_named'), { name: tag.name })}
                          >
                            <Icon name="trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {confirm && (
              <div className={styles.form} role="alert">
                <p>
                  {formatUi(t('viewer.delete_tag_confirm'), { name: confirm.name, count: documents.filter((doc) => doc.tagIds?.includes(confirm.id)).length })}
                </p>
                <div className={styles.actions}>
                  <button
                    ref={cancelDelete}
                    disabled={pending}
                    onClick={() => {
                      setConfirm(null);
                      ref.current?.focus();
                    }}
                  >
                    {t('workspace.cancel')}
                  </button>{' '}
                  <button
                    className={styles.destructive}
                    disabled={pending}
                    onClick={() => {
                      after(
                        () => onDelete(confirm.id, confirm.etag),
                        () => {
                          setConfirm(null);
                          setNotice('viewer.tag_deleted');
                          done.current?.focus();
                        },
                      );
                    }}
                  >
                    {t('viewer.delete_permanently')}
                  </button>
                </div>
              </div>
            )}
            {!confirm && (
              <div className={styles.actions}>
                <button className={styles.primary} ref={done} disabled={pending} onClick={onClose}>
                  {t('viewer.done')}
                </button>
              </div>
            )}
          </>
        ) : null}
        {form}
      </div>
    </div>
  );
}
export type TagDialogState = DialogState;
