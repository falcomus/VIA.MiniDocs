import { translate } from './features/localization/messages';
import type { Language } from './features/localization/language';

/** Build-time constants only: no server details, credentials or runtime network requests. */
export const buildInfo = __MINIDOCS_BUILD_INFO__;
const { version, buildId, kind } = buildInfo;
export const buildLabel = kind === 'build' ? 'Build' : 'Dev';
export const buildIdentification = `Frontend-Version ${version} · ${buildLabel} ${buildId}`;

export function localizedBuildIdentification(language: Language): string {
  return `${translate(language, 'common.build')} ${version} · ${buildLabel} ${buildId}`;
}
