/**
 * Search key for place names: case-, accent- and punctuation-insensitive.
 * "Ñuñoa", "nunoa", "ÑUÑOA" → "nunoa"; "Til Til", "Tiltil" → "tiltil";
 * "O'Higgins" → "ohiggins"; "Los Ángeles" → "losangeles".
 *
 * @internal
 */
export function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Like {@link searchKey} but keeps word boundaries as single spaces, so substring search
 * does not match across words ("san" must not match "Los Andes").
 *
 * @internal
 */
export function wordsKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
