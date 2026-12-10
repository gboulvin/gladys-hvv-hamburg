// Multi-language texts shown by the code (widget content, action messages).
// Gladys picks the user's language and falls back to English.

/** Build a `{ en, fr, de, es }` text. */
export function t(en, fr, de, es) {
  return { en, fr, de, es };
}
