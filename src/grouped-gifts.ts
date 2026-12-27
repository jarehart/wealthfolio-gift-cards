import { balance } from '../shared/balance-history.ts';
import type { Gift } from './gifts.ts';
import { merchantIdentity } from './merchants.ts';

type WalletCard = { item: Gift; number: number; amount: bigint; expired: boolean };
export type MerchantGroup = ReturnType<typeof merchantIdentity> & { cards: WalletCard[]; totals: Map<string, bigint> };

export function groupGifts(gifts: Gift[], today: string) {
  const keys = new Map<string, MerchantGroup>();
  for (const item of gifts) {
    const merchant = merchantIdentity(item.merchant);
    const group: MerchantGroup = keys.get(merchant.key) ?? { ...merchant, cards: [], totals: new Map() };
    const amount = balance(item.history);
    const expired = Boolean(item.expires && item.expires < today);
    group.cards.push({ item, number: group.cards.length + 1, amount, expired });
    group.totals.set(item.currency, (group.totals.get(item.currency) ?? 0n) + (expired ? 0n : amount));
    keys.set(merchant.key, group);
  }
  return [...keys.values()].sort((left, right) => left.name.localeCompare(right.name));
}

export function walletTotals(groups: MerchantGroup[]) {
  const totals = new Map<string, bigint>();
  for (const group of groups) {
    for (const [currency, amount] of group.totals) totals.set(currency, (totals.get(currency) ?? 0n) + amount);
  }
  return totals;
}
