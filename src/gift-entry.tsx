import { useState } from 'react';
import { decimalUnits, formatUnits, todayUtc } from '../shared/addon-values.ts';
import { Entry } from '../shared/balance-entry.tsx';
import { trackerId } from '../shared/balance-history.ts';
import { cleanBalance, previewGiftRows, type GiftPreviewRow } from './bulk.ts';
import { startGift, type Gift } from './gifts.ts';
import { merchantIdentity, merchants } from './merchants.ts';

type AddCards = (cards: Gift[]) => Promise<boolean>;

export function QuickGift({ busy, add }: { busy: boolean; add: AddCards }) {
  const [label, setLabel] = useState('');
  const [optional, setOptional] = useState(false);
  const [issue, setIssue] = useState('');
  const match = merchantIdentity(label);
  const alias = match.recognized && match.name.toLowerCase() !== label.trim().toLowerCase();

  return <section className="panel wallet-entry" id="new-gift-card" aria-label="Add a gift card">
    <h2>Add a gift card</h2>
    <Entry action="Save gift card" enterField="balance" busy={busy} submit={async (fields) => {
      setIssue('');
      const currency = fields.currency?.trim().toUpperCase() || 'USD';
      let gift: Gift;
      try {
        gift = startGift({
          merchant: match.name, nickname: fields.nickname ?? '', currency,
          balance: cleanBalance(fields.balance ?? '', currency), date: fields.date || todayUtc(),
          expires: fields.expires || null,
        }, trackerId());
      } catch {
        setIssue('Check the merchant, balance, and any optional dates or currency.');
        return false;
      }
      if (!await add([gift])) return false;
      setLabel('');
      return true;
    }}>
      <label>Merchant<input name="merchant" list="gift-merchants" value={label} maxLength={100} placeholder="e.g. Target"
        onChange={(event) => setLabel(event.target.value)} />
        <datalist id="gift-merchants">{merchants.map(({ name }) => <option key={name} value={name} />)}</datalist>
        {alias && <span className="muted">Groups under {match.name}</span>}
      </label>
      <label>Starting balance<input name="balance" inputMode="decimal" placeholder="25.00" /></label>
      <div className="wallet-options">
        <button type="button" aria-expanded={optional} aria-controls="gift-options"
          onClick={() => setOptional(!optional)}>Nickname, currency, and expiry</button>
        {optional && <div id="gift-options" className="grid">
          <label>Nickname<input name="nickname" placeholder="e.g. Birthday" maxLength={140} /></label>
          <label>Currency<input name="currency" defaultValue="USD" maxLength={3} /></label>
          <label>Balance date<input type="date" name="date" defaultValue={todayUtc()} /></label>
          <label>Expiry date<input type="date" name="expires" /></label>
        </div>}
      </div>
      {issue && <p role="alert" className="notice wallet-options">{issue}</p>}
    </Entry>
  </section>;
}

export function BulkGift({ busy, add }: { busy: boolean; add: AddCards }) {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<GiftPreviewRow[] | null>(null);
  const [issue, setIssue] = useState('');
  const cards = preview?.flatMap((row) => row.gift ? [row.gift] : []) ?? [];
  const failed = preview && preview.length !== cards.length;

  function runPreview() {
    try {
      setPreview(previewGiftRows(text, todayUtc(), trackerId));
      setIssue('');
    } catch (cause) {
      setPreview(null);
      setIssue(cause instanceof Error ? cause.message : 'Could not read the rows.');
    }
  }

  return <section className="panel wallet-entry" id="bulk-gift-cards" aria-label="Add multiple gift cards">
    <h2>Add multiple gift cards</h2>
    <p>Paste two columns from a spreadsheet or enter one card per line.</p>
    <label>Gift cards to paste
      <textarea rows={4} value={text} placeholder={'Target, 25\nStarbucks, 10\nTarget, 50'} onChange={(event) => {
        setText(event.target.value);
        setPreview(null);
        setIssue('');
      }} />
      <span className="muted">Merchant and balance are required. You can also include nickname, currency, and expiry (YYYY-MM-DD). Currency defaults to USD.</span>
    </label>
    <div className="toolbar">
      <button type="button" className="primary" disabled={busy || !text.trim()} onClick={runPreview}>Preview cards</button>
    </div>
    {issue && <p className="notice" role="alert">{issue}</p>}
    {preview && <section aria-label="Gift card preview">
      <h3>{failed ? 'Check the highlighted rows' : `${cards.length} ${cards.length === 1 ? 'card' : 'cards'} ready`}</h3>
      <div className="table" tabIndex={0} role="region" aria-label="Scrollable gift card preview">
        <table><thead><tr><th>Row</th><th>Merchant group</th><th>Balance</th><th>Nickname</th><th>Expiry</th></tr></thead>
          <tbody>{preview.map((row) => <tr key={row.row}><td>{row.row}</td>{row.gift ? <>
            <th scope="row">{row.gift.merchant}</th>
            <td className="amount">{formatUnits(decimalUnits(row.gift.history[0].amount), row.gift.currency)}</td>
            <td>{row.gift.nickname || '—'}</td><td>{row.gift.expires || '—'}</td>
          </> : <td colSpan={4} className="notice">{row.issue}</td>}</tr>)}</tbody>
        </table>
      </div>
      {!failed && <p className="muted">Each row adds a separate card, even when two cards have the same merchant and balance.</p>}
      <button type="button" className="primary" disabled={busy || Boolean(failed) || cards.length === 0} onClick={() => add(cards)}>
        Save {cards.length} {cards.length === 1 ? 'card' : 'cards'}
      </button>
    </section>}
  </section>;
}
