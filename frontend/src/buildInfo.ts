/** Build-time constants only: no server details, credentials or runtime network requests. */
export const buildInfo = __MINIDOCS_BUILD_INFO__;
const { version, buildId, kind } = buildInfo;
export const buildLabel = kind === 'build' ? 'Build' : 'Dev';
export const buildIdentification = `Frontend-Version ${version} · ${buildLabel} ${buildId}`;
