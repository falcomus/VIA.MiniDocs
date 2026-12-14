import { operationText } from '../localization/operationText';
export const archiveLimits = {
  zipBytes: 100 * 1024 * 1024,
  uncompressedBytes: 200 * 1024 * 1024,
  pdfBytes: 25 * 1024 * 1024,
  textBytes: 10 * 1024 * 1024,
  pageBytes: 1024 * 1024,
  pages: 10_000,
  pdfs: 100,
  entries: 200,
  nameCodePoints: 255,
  compressionRatio: 100,
} as const;

export function archiveNameKey(name: string): string {
  return name.normalize('NFC').toLowerCase();
}

export function validateArchiveName(name: string): string {
  const segments = name.split('/');
  const isDirectory = name.endsWith('/');
  const names = isDirectory ? segments.slice(0, -1) : segments;
  if (
    !name ||
    [...name].length > archiveLimits.nameCodePoints ||
    name.startsWith('/') ||
    name.includes('\\') ||
    /[\x00-\x1f\x7f-\x9f:]/.test(name) ||
    hasUnpairedSurrogate(name) ||
    names.some((segment) => !segment || segment === '.' || segment === '..')
  )
    throw new RangeError(operationText('operation.the_zip_filename_is_invalid_or_unsafe'));
  const baseName = names.at(-1);
  if (!baseName) throw new RangeError(operationText('operation.the_zip_filename_is_invalid'));
  return baseName;
}

function hasUnpairedSurrogate(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!Number.isInteger(next) || next < 0xdc00 || next > 0xdfff) return true;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return true;
  }
  return false;
}

export function isArchiveMetadataPath(name: string): boolean {
  const segments = name.split('/');
  const base = segments.at(-1)?.toLowerCase() ?? '';
  return (
    segments.some((segment) => segment.toLowerCase() === '__macosx') ||
    base === '.ds_store' ||
    base === 'thumbs.db' ||
    base.startsWith('._')
  );
}
