/** Keep digits only: "+212 6 12 34 56 78" becomes "212612345678". */
export const waDigits = (n: string) => (n ?? '').replace(/\D/g, '');

/** wa.me link, or '#' when no valid number is configured (so a missing number never opens a wrong chat). */
export function waLink(number: string, text?: string): string {
  const d = waDigits(number);
  if (d.length < 8) return '#';
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
