/** The three looks of the landing. Only Noche is public until LOOKS_LIVE. */
export const LOOKS = ['noche', 'niebla', 'cristal'] as const;
export type Look = (typeof LOOKS)[number];
