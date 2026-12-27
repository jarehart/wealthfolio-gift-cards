import { useEffect, useState } from 'react';
import { ZodError } from 'zod';
import { storedJson } from './addon-values.ts';

type Storage = { get: (key: string) => Promise<string | null>; set: (key: string, value: string) => Promise<void> };
export type SaveRecords<T> = (change: (records: T) => T, message: string) => Promise<boolean>;

export function useBalanceRecords<T>(storage: Storage, key: string, parse: (raw: string | null) => T) {
  const [snapshot, setSnapshot] = useState<{ raw: string | null; records: T } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    storage.get(key).then((raw) => {
      if (active) setSnapshot({ raw, records: parse(raw) });
    }).catch(() => { if (active) setError('Could not read saved records.'); });
    return () => { active = false; };
  }, [storage, key, parse]);

  const save: SaveRecords<T> = async (change, message) => {
    if (!snapshot || busy) return false;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const raw = await storage.get(key);
      if (raw !== snapshot.raw) {
        setSnapshot({ raw, records: parse(raw) });
        setError('Saved records changed. Check the latest balance and try again.');
        return false;
      }
      let records: T;
      let output: string;
      try {
        records = change(snapshot.records);
        output = storedJson(records);
      } catch (cause) {
        setError(cause instanceof ZodError
          ? `Check ${String(cause.issues[0]?.path.at(-1) ?? 'the entry')}. ${cause.issues[0]?.message ?? ''}`
          : cause instanceof Error ? cause.message : 'Check the entry and try again.');
        return false;
      }
      await storage.set(key, output);
      setSnapshot({ raw: output, records });
      setNotice(message);
      return true;
    } catch {
      setError('Could not save the record in Wealthfolio.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { records: snapshot?.records, busy, notice, error, save };
}

export function BalanceStatus({ notice, error, loaded }: { notice: string; error: string; loaded: boolean }) {
  return <>
    {notice && <p className="notice" role="status">{notice}</p>}
    {error && <p className="notice" role="alert">{error}</p>}
    {!loaded && !error && <p role="status">Loading saved records…</p>}
  </>;
}
