/** Pictures of the rooms and of the story, printed by lab/obrazky.ts. */
const ALL = import.meta.glob<string>('./obrazky/*.webp', { eager: true, query: '?url', import: 'default' });

export const picture = (id: string): string => ALL[`./obrazky/${id}.webp`]!;

/** The map opens without white panels. */
export function preload(ids: readonly string[]): void {
  for (const id of ids) {
    const i = new Image();
    i.decoding = 'async';
    i.src = picture(id);
  }
}
