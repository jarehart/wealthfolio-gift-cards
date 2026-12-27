import type { AddonContext } from '@wealthfolio/addon-sdk';
import { TickerAvatar } from '@wealthfolio/ui';
import { Attribution } from '../shared/attribution.tsx';
import { useState } from 'react';
import { formatUnits, todayUtc } from '../shared/addon-values.ts';
import { BalanceDetails } from '../shared/balance-entry.tsx';
import { recordMovement } from '../shared/balance-history.ts';
import { BalanceStatus, useBalanceRecords } from '../shared/balance-storage.tsx';
import { mergeGiftRows } from './bulk.ts';
import { BulkGift, QuickGift } from './gift-entry.tsx';
import { readGifts, type Gift } from './gifts.ts';
import { groupGifts, walletTotals } from './grouped-gifts.ts';
import { merchantIdentity, merchantMark, merchantText } from './merchants.ts';
import '../shared/addon-layout.css';
import './gift-cards.css';

const storageKey = 'gift-cards-v1';
const actions = { set: 'Set balance', add: 'Reload', use: 'Record spend' };

function Totals({ totals }: { totals: Map<string, bigint> }) {
  return <span className="wallet-totals">{[...totals].sort(([left], [right]) => left.localeCompare(right)).map(([currency, total]) =>
    <strong key={currency}>{formatUnits(total, currency)}</strong>)}</span>;
}

function GiftCards({ storage }: { storage: AddonContext['api']['storage'] }) {
  const { records, busy, notice, error, save } = useBalanceRecords(storage, storageKey, readGifts);
  const [entry, setEntry] = useState<'one' | 'multiple' | null>(null);
  const [selected, setSelected] = useState<string | null | undefined>();
  const [search, setSearch] = useState('');
  const today = todayUtc();
  const groups = groupGifts(records?.gifts ?? [], today);
  const text = merchantText(search);
  const alias = merchantIdentity(search).key;
  const shown = groups.filter((group) => !text || group.key.includes(text) || group.key === alias ||
    group.cards.some(({ item }) => merchantText(`${item.merchant} ${item.nickname}`).includes(text)));
  const focused = shown.find((group) => group.key === selected) ??
    (selected === undefined && shown.length === 1 ? shown[0] : undefined);
  const entryMode = entry ?? (records && !groups.length ? 'one' : null);

  async function add(cards: Gift[]) {
    const message = cards.length === 1 ? 'Gift card saved.' : `${cards.length} gift cards saved.`;
    if (!await save((current) => ({ ...current, gifts: mergeGiftRows(current.gifts, cards) }), message)) return false;
    const keys = new Set(cards.map(({ merchant }) => merchantIdentity(merchant).key));
    setSearch('');
    setSelected(keys.size === 1 ? [...keys][0] : null);
    setEntry(null);
    return true;
  }

  return <main className="toolkit gift-wallet">
    <header className="wallet-header">
      <div>
        <h1>Gift Cards</h1>
        <p className="muted">See what’s available by merchant and keep each card’s balance up to date.</p>
      </div>
      {records && <div className="toolbar wallet-buttons">
        <button className="primary" type="button" aria-expanded={entryMode === 'one'} onClick={() => setEntry('one')}>
          Add a gift card
        </button>
        <button type="button" aria-expanded={entryMode === 'multiple'} onClick={() => setEntry('multiple')}>Add multiple</button>
        {entryMode && groups.length > 0 && <button type="button" onClick={() => setEntry(null)}>Close entry</button>}
      </div>}
    </header>
    <BalanceStatus notice={notice} error={error} loaded={Boolean(records)} />
    {entryMode === 'one' && <QuickGift busy={busy} add={add} />}
    {entryMode === 'multiple' && <BulkGift busy={busy} add={add} />}
    {groups.length > 0 && <section className="wallet-body" aria-label="Gift card wallet">
      <div className="wallet-summary">
        <div><h2>Available balance</h2><Totals totals={walletTotals(groups)} /></div>
        <p>{records?.gifts.length} {records?.gifts.length === 1 ? 'card' : 'cards'} across {groups.length} {groups.length === 1 ? 'merchant' : 'merchants'}</p>
      </div>
      {groups.length > 1 && <label className="wallet-search">Find a card
        <input type="search" value={search} placeholder="Merchant or nickname" onChange={(event) => setSearch(event.target.value)} />
      </label>}
      {shown.length === 0 && <p>Nothing matches this search.</p>}
      <div className="wallet-deck">
        {shown.map((group) => <button type="button" key={group.key} className="wallet-merchant"
          data-accent={group.accent} data-stack={group.cards.length > 1} aria-expanded={focused?.key === group.key}
          aria-controls={focused?.key === group.key ? 'wallet-merchant-cards' : undefined}
          onClick={() => setSelected(focused?.key === group.key ? null : group.key)}>
          <span className="wallet-mark" aria-hidden="true">
            {group.logo ? <TickerAvatar symbol={group.logo} className="wallet-logo" /> : merchantMark(group.name)}
          </span>
          <span className="wallet-identity">
            <span className="wallet-name">{group.name}</span>
            <span className="wallet-count">{group.cards.length} {group.cards.length === 1 ? 'card' : 'cards'}</span>
          </span>
          <Totals totals={group.totals} />
        </button>)}
      </div>
      {focused && <section id="wallet-merchant-cards" className="wallet-merchant-cards" aria-label={`${focused.name} cards`}>
        <div className="wallet-detail-heading">
          <h2>{focused.name}</h2>
          <button type="button" onClick={() => setSelected(null)}>Close cards</button>
        </div>
        <div className="wallet-cards">
          {focused.cards.map(({ item, number, expired }) => {
            const label = item.nickname || (focused.cards.length > 1 ? `Card ${number}` : focused.name);
            return <BalanceDetails key={item.id} label={label}
              description={item.expires ? `${expired ? 'Expired' : 'Expires'} ${item.expires}` : undefined}
              history={item.history} actions={actions} updateLabel="Update gift card"
              format={(value) => formatUnits(value, item.currency)} busy={busy} submit={(fields) => save((current) => ({
                ...current, gifts: current.gifts.map((card) => card.id === item.id
                  ? { ...card, history: recordMovement(card.history, fields) } : card),
              }), 'Balance updated.')} />;
          })}
        </div>
      </section>}
    </section>}
    <Attribution />
  </main>;
}

export default function enable(ctx: AddonContext) {
  ctx.router.add({
    id: 'gift-cards', path: '/addons/family-toolkit-gift-cards',
    title: 'Gift Cards', component: () => <GiftCards storage={ctx.api.storage} />,
  });
}
