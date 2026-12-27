import { useRef, useState, type ReactNode } from 'react';
import { decimalUnits, todayUtc } from './addon-values.ts';
import { balance, type Movement } from './balance-history.ts';
import './balance-entry.css';

export type Fields = Record<string, string>;

export function Entry({ heading, action, busy, children, submit, enterField }: {
  heading?: string; action: string; busy: boolean; children: ReactNode; submit: (fields: Fields) => Promise<boolean>; enterField?: string;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  async function save() {
    if (!busy && form.current && await submit(Object.fromEntries(new FormData(form.current)) as Fields)) {
      form.current.reset();
      setOpen(false);
    }
  }
  const body = <form ref={form} onSubmit={(event) => event.preventDefault()} onKeyDown={(event) => {
    if (event.key === 'Enter' && !event.repeat && !event.nativeEvent.isComposing &&
        event.target instanceof HTMLInputElement && event.target.name === enterField) {
      event.preventDefault();
      void save();
    }
  }}>
    <div className="grid">{children}</div>
    <button className="primary" type="button" disabled={busy} onClick={save}>{action}</button>
  </form>;
  return heading ? <div className="panel">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{heading}</button>
    {open && body}
  </div> : body;
}

export function BalanceDetails({ label, heading, description, history, actions, updateLabel, format, busy, submit }: {
  label: string;
  heading?: string;
  description?: string;
  history: Movement[];
  actions: Record<Movement['kind'], string>;
  updateLabel: string;
  format: (amount: bigint) => string;
  busy: boolean;
  submit: (fields: Fields) => Promise<boolean>;
}) {
  const latest = history.at(-1);
  const [kind, setKind] = useState<Movement['kind']>('use');
  const [mode, setMode] = useState<'update' | 'history' | null>(null);
  return <article className="panel" aria-label={label}>
    <h3>{heading ?? label}</h3>
    <p><strong>{format(balance(history))}</strong>{latest && <span className="muted"> · Recorded {latest.date}</span>}</p>
    {description && <p className="muted">{description}</p>}
    <div className="toolbar">
      <button type="button" aria-expanded={mode === 'update'} onClick={() => setMode(mode === 'update' ? null : 'update')}>{updateLabel}</button>
      <button type="button" aria-expanded={mode === 'history'} onClick={() => setMode(mode === 'history' ? null : 'history')}>Balance history</button>
    </div>
    {mode === 'update' && <div className="balance-history">
      <Entry busy={busy} action="Save balance entry" submit={submit}>
        <label>Balance action<select name="kind" value={kind} onChange={(event) => setKind(event.target.value as Movement['kind'])}>
          {Object.entries(actions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>{kind === 'set' ? 'New balance' : 'Amount'}<input name="amount" inputMode="decimal" /></label>
        <label>Date<input type="date" name="date" defaultValue={todayUtc()} min={latest?.date} /></label>
        <label>Note<input name="note" placeholder="Optional" maxLength={140} /></label>
      </Entry>
    </div>}
    {mode === 'history' && <div className="balance-history">
      <div className="table" role="region" aria-label="Scrollable balance history" tabIndex={0}>
        <table><thead><tr><th>Date</th><th>Action</th><th>Amount</th><th>Note</th></tr></thead>
          <tbody>{history.map((row, index) => <tr key={index}>
            <td>{row.date}</td><td>{actions[row.kind]}</td><td className="amount">{format(decimalUnits(row.amount))}</td><td>{row.note || '—'}</td>
          </tr>).reverse()}</tbody>
        </table>
      </div>
    </div>}
  </article>;
}

