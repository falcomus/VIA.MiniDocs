/** One explicit document operation must never silently truncate a selection. */
export const documentActionLimit = 100;
export const documentLimitMessage = `Bitte höchstens ${documentActionLimit} Dokumente auswählen.`;
export function documentBatchError(count: number): string {
  if (count < 1) return 'Bitte mindestens ein Dokument auswählen.';
  return count > documentActionLimit ? documentLimitMessage : '';
}
