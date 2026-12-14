import { useLocale } from '../features/localization/useLocale';

export function DemoLoading() {
  const { t } = useLocale();
  return <p role="status">{t('common.loadingDemo')}</p>;
}
