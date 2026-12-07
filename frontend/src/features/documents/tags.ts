export type TagId = string;
export interface TagDefinition {
  readonly id: TagId;
  readonly etag?: string;
  readonly name: string;
  readonly description: string;
  readonly color: string;
}
/**
 * Twelve suggested colors; arbitrary valid stored colors remain supported.
 * Order matches WorkspacePendingTranscriptHttp.ImportTagColors for automatic imports.
 */
export const tagPalette = [
  { name: 'Grün', color: '#2e7d4f' },
  { name: 'Ocker', color: '#b7791f' },
  { name: 'Rot', color: '#c0392b' },
  { name: 'Blau', color: '#2b6cb0' },
  { name: 'Petrol', color: '#2c7a7b' },
  { name: 'Violett', color: '#6b46c1' },
  { name: 'Pink', color: '#d53f8c' },
  { name: 'Schiefer', color: '#4a5568' },
  { name: 'Braun', color: '#9c4221' },
  { name: 'Smaragd', color: '#2f855a' },
  { name: 'Dunkelblau', color: '#225b79' },
  { name: 'Orange', color: '#b54708' },
] as const;

export function defaultTagColor(tagCount: number): string {
  return tagPalette[tagCount % tagPalette.length].color;
}

export const demoTags: readonly TagDefinition[] = [
  { id: 'projekt', name: 'Projekt', description: 'Projektarbeit', color: '#225b79' },
  { id: 'aufgabe', name: 'Aufgabe', description: 'Offene Aufgaben', color: '#b54708' },
  { id: 'idee', name: 'Idee', description: 'Gedanken und Entwürfe', color: '#6941c6' },
];
/** Unknown IDs are omitted rather than displayed as misleading tag names. */
export function tagNames(
  ids: readonly TagId[] | undefined,
  tags: readonly TagDefinition[],
): string[] {
  return (ids ?? []).flatMap((id) => {
    const tag = tags.find((item) => item.id === id);
    return tag ? [tag.name] : [];
  });
}
