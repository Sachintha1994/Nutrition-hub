/** Rules for the water and cardio amounts people type in. Pure functions only. */

/**
 * One sip for an average adult. Bennett et al. (2009) measured a mean of 16 ml when adults drank
 * water without knowing they were watched (doi.org/10.1007/s00455-008-9183-y). Colevas et al.
 * found 16.7 ml, 19 for men and 15 for women (PMC10202029).
 */
export const SIP_ML = 16;
export const GLASS_ML = 250;

export type AmountField = 'sips' | 'cardio';

const LIMITS: Record<AmountField, { max: number; unit: string }> = {
  sips: { max: 200, unit: 'sips' },
  cardio: { max: 5000, unit: 'kcal' },
};

export const sipsToMl = (sips: number) => sips * SIP_ML;

/** The typed whole number, null for an empty field, or undefined if it can't be used. */
export function parseAmount(field: AmountField, text: string): number | null | undefined {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (!/^\d+$/.test(trimmed)) return undefined;
  const value = Number(trimmed);
  return value >= 1 && value <= LIMITS[field].max ? value : undefined;
}

export function amountHint(field: AmountField): string {
  const { max, unit } = LIMITS[field];
  return `Enter a whole number from 1 to ${max} ${unit}`;
}
