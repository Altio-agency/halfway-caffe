/** Serialise JSON-LD so that data containing "</script>" or U+2028 can never break out of the script tag. */
export const safeJson = (o: unknown): string =>
  JSON.stringify(o)
    .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
