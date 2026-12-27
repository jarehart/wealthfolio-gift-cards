import { z } from 'zod';
import { amount, currency, date, history, name, note, openingBalance } from '../shared/balance-history.ts';

const giftInput = z.object({
  merchant: name, nickname: note, currency, balance: amount, date, expires: date.nullable(),
});
const gift = giftInput.omit({ date: true, balance: true }).extend({ id: name, history });
const gifts = z.object({ version: z.literal(1), gifts: z.array(gift) });

export type Gift = z.infer<typeof gift>;
type GiftCards = z.infer<typeof gifts>;

export function readGifts(raw: string | null): GiftCards {
  return raw === null ? { version: 1, gifts: [] } : gifts.parse(JSON.parse(raw));
}

export function startGift(raw: object, id: string): Gift {
  const { date, balance, ...item } = giftInput.parse(raw);
  return { ...item, id, history: openingBalance(date, balance) };
}
