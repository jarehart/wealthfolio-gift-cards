import Papa from 'papaparse';
import { merchantIdentity } from './merchants.ts';
import { startGift, type Gift } from './gifts.ts';

const columns = ['merchant', 'balance', 'nickname', 'currency', 'expires'] as const;
const headings: Record<string, typeof columns[number]> = {
  merchant: 'merchant', vendor: 'merchant', store: 'merchant', balance: 'balance', amount: 'balance',
  nickname: 'nickname', label: 'nickname', currency: 'currency', expiry: 'expires', expires: 'expires',
  'expiry date': 'expires', expiration: 'expires', 'expiration date': 'expires',
};
const maxRows = 100;

export function cleanBalance(value: string, currency: string) {
  const trimmed = value.trim();
  const withoutSymbol = (currency === 'USD' ? trimmed.replace(/^\$\s*/, '') : trimmed);
  return /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(withoutSymbol) ? withoutSymbol.replace(/,/g, '') : withoutSymbol;
}

export function previewGiftRows(text: string, date: string, makeId: () => string) {
  if (text.length > 100_000) throw new Error('Paste up to 100 cards at a time.');
  if (!text.trim()) throw new Error('Paste one gift card per line.');
  const delimiter = text.split(/\r?\n/).find((line) => line.trim())?.includes('\t') ? '\t' : ',';
  const parsed = Papa.parse<string[]>(text, { delimiter, skipEmptyLines: 'greedy' });
  if (parsed.errors.length) throw new Error('Check the pasted columns and any text in quotes.');
  const [first, ...rest] = parsed.data;
  if (!first) throw new Error('Paste one gift card per line.');
  const detected = first.map((field) => {
    const key = field.trim().toLowerCase();
    return Object.hasOwn(headings, key) ? headings[key] : undefined;
  });
  const header = detected.includes('merchant') && detected.includes('balance');
  if (header && (detected.some((value) => !value) || new Set(detected).size !== detected.length)) {
    throw new Error('Use each supported header once. Merchant and Balance are required.');
  }
  const order = header ? detected : columns;
  const lines = header ? rest : parsed.data;
  if (!lines.length) throw new Error('Add at least one row below the header.');
  if (lines.length > maxRows) throw new Error('Paste up to 100 cards at a time.');
  return lines.map((line, index) => {
    const row = index + (header ? 2 : 1);
    if (line.length > order.length) return { row, issue: 'Too many columns. Put text that contains a comma in quotes.' } as const;
    const values = Object.fromEntries(line.map((field, offset) => [order[offset], field.trim()]));
    const currency = values.currency?.toUpperCase() || 'USD';
    const merchant = merchantIdentity(values.merchant ?? '');
    try {
      const gift = startGift({
        merchant: merchant.name, balance: cleanBalance(values.balance ?? '', currency), currency, date,
        nickname: values.nickname ?? '', expires: values.expires || null,
      }, makeId());
      return { row, gift, recognized: merchant.recognized } as const;
    } catch {
      return { row, issue: 'Check the merchant, balance, currency code, and any expiry date.' } as const;
    }
  });
}

export type GiftPreviewRow = ReturnType<typeof previewGiftRows>[number];

export function mergeGiftRows(saved: Gift[], additions: Gift[]) {
  const ids = new Set(saved.map(({ id }) => id));
  return [...saved, ...additions.filter(({ id }) => {
    if (ids.has(id)) return false;
    ids.add(id);
    return true;
  })];
}
