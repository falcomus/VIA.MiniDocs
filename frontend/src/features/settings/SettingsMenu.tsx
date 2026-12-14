import type { OpeningMode } from '../viewer/openingMode';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { useTheme } from './useTheme';
import type { ThemeMode } from './theme';
import { localizedBuildIdentification } from '../../buildInfo';
import { useLocale } from '../localization/useLocale';
import { LanguageSelector } from '../localization/LanguageSelector';
import styles from './SettingsMenu.module.css';
export function SettingsMenu({
  onManageTags,
  onDemoReset,
  openingMode,
  onOpeningModeChange,
}: {
  readonly onDemoReset?: () => void;
  readonly onManageTags: () => void;
  readonly openingMode: OpeningMode;
  readonly onOpeningModeChange: (mode: OpeningMode) => void;
}) {
  const { language, t } = useLocale();
  const [open, setOpen] = useState(false);
  const { mode, setMode } = useTheme();
  const root = useRef<HTMLDivElement>(null);
  const gear = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        gear.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  const choices: readonly [ThemeMode, string, 'sun' | 'moon' | 'monitor'][] = [
    ['light', t('common.light'), 'sun'],
    ['dark', t('common.dark'), 'moon'],
    ['system', t('common.system'), 'monitor'],
  ];
  return (
    <div className={styles.root} ref={root}>
      <button
        ref={gear}
        type="button"
        className={styles.gear}
        title={t('common.settings')}
        aria-label={t('common.settings')}
        aria-expanded={open}
        aria-controls="settings-panel"
        onClick={() => setOpen(!open)}
      >
        <Icon name="gear" />
      </button>
      {open && (
        <section id="settings-panel" className={styles.panel} aria-label={t('common.settings')}>
          <h2>{t('common.settings')}</h2>
          <fieldset>
            <legend>{t('common.appearance')}</legend>
            <div className={styles.choices}>
              {choices.map(([value, label, icon]) => (
                <label key={value}>
                  <input
                    ref={mode === value ? first : undefined}
                    type="radio"
                    name="theme-mode"
                    value={value}
                    checked={mode === value}
                    onChange={() => setMode(value)}
                  />
                  <Icon name={icon} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <LanguageSelector />
          <fieldset>
            <legend>{t('settings.openDocuments')}</legend>
            <div className={styles.choices}>
              {(
                [
                  ['overlay', t('settings.overlay'), 'overlay'],
                  ['tab', t('settings.tab'), 'external'],
                ] as const
              ).map(([value, label, icon]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="opening-mode"
                    checked={openingMode === value}
                    onChange={() => onOpeningModeChange(value)}
                  />
                  <Icon name={icon} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <button
            className={styles.manage}
            onClick={() => {
              setOpen(false);
              gear.current?.focus();
              onManageTags();
            }}
          >
            <Icon name="tag" />
            <span>{t('settings.manageTags')}</span>
            <Icon name="chevron" />
          </button>
          {onDemoReset && (
            <button
              type="button"
              className={styles.manage}
              onClick={() => {
                setOpen(false);
                gear.current?.focus();
                onDemoReset();
              }}
            >
              {t('settings.resetDemo')}
            </button>
          )}
          <p className={styles.buildInfo}>{localizedBuildIdentification(language)}</p>
        </section>
      )}
    </div>
  );
}
