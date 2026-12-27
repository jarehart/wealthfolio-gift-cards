import { z } from 'zod';
import { canonicalDecimal, currencyCode, decimalUnits, positiveDecimal, validDate } from './addon-values.ts';

export const date = z.string().refine(validDate, 'Enter a valid date.');
export const amount = z.string().regex(positiveDecimal, 'Enter a nonnegative amount without commas or currency symbols.').transform(canonicalDecimal);
export const name = z.string().trim().min(1, 'Enter a name.').max(100);
export const currency = z.string().trim().toUpperCase().regex(currencyCode, 'Enter a three-letter currency code.');
export const note = z.string().trim().max(140);
const movement = z.object({
  kind: z.enum(['set', 'add', 'use']), date, amount, note,
});
export const history = z.array(movement).min(1);
export type Movement = z.infer<typeof movement>;

export function openingBalance(date: string, amount: string): Movement[] {
  return [{ kind: 'set', amount, date, note: 'Opening balance' }];
}

export function trackerId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(16).padStart(8, '0')).join('');
}

export function balance(history: Movement[]) {
  return history.reduce((total, item) => {
    const value = decimalUnits(item.amount);
    switch (item.kind) {
      case 'set': return value;
      case 'add': return total + value;
      case 'use': return total - value;
    }
  }, 0n);
}

export function recordMovement(history: Movement[], raw: object) {
  const item = movement.parse(raw);
  const latest = history.at(-1);
  if (latest && item.date < latest.date) throw new Error('Choose a date on or after the latest recorded entry.');
  if (item.kind !== 'set' && decimalUnits(item.amount) === 0n) throw new Error('Enter an amount greater than zero.');
  const next = [...history, item];
  if (balance(next) < 0n) throw new Error('This amount exceeds the recorded balance. Set the correct balance first.');
  return next;
}
