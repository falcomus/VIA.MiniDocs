import { useLocale } from '../localization/useLocale';
import type { DocumentSummary } from '../documents/document.types';
import styles from './DocumentViewer.module.css';
import { DemoInkPage } from '../documents/DemoInkPage';
export function ViewerPage({
  document,
  page,
  zoom,
}: {
  readonly document: DocumentSummary;
  readonly page: number;
  readonly zoom: number;
}) {
  const { t } = useLocale();
  return (
    <div className={styles.page} style={{ width: `${zoom * 6.8}px` }}>
      <DemoInkPage document={document} page={page} label={t('viewer.synthetic_demo_page_not_a_pdf')} />
    </div>
  );
}
