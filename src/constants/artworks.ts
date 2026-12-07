export const ARTWORKS_TYPES_BY_ID: Record<number, string> = {
  1: 'Artwork',
  2: 'Key art without logo',
  3: 'Key art with logo',
  4: 'Concept art',
  5: 'Game logo (white)',
  6: 'Game logo (black)',
  7: 'Game logo (color)',
  8: 'Main cover',
  9: 'Historical cover',
  10: 'Alternative cover',
  11: 'Square cover',
  12: 'Infographic',
  13: 'Icon',
  14: 'Historical logo',
  15: 'Historical icon',
  16: 'Historical artwork',
}

export type ArtworkType = keyof typeof ARTWORKS_TYPES_BY_ID
