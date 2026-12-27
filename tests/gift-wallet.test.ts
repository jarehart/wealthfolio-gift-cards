import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decimalUnits } from '../shared/addon-values.ts';
import { mergeGiftRows, previewGiftRows } from '../src/bulk.ts';
import { groupGifts, walletTotals } from '../src/grouped-gifts.ts';
import { merchantIdentity } from '../src/merchants.ts';

test('wallet groups major merchant aliases and preserves custom and non-Latin vendors', () => {
  assert.equal(merchantIdentity('AMZN Gift Card').name, 'Amazon');
  assert.equal(merchantIdentity('Gift Card for Amazon.com').key, 'amazon');
  assert.equal(merchantIdentity('Starbucks coffee').name, 'Starbucks');
  assert.equal(merchantIdentity('Target Optical').recognized, false);
  assert.equal(merchantIdentity('Corner Books').key, merchantIdentity('corner books gift card').key);
  assert.notEqual(merchantIdentity('表参道商店').key, merchantIdentity('品川商店').key);
});

test('bulk entry accepts reordered spreadsheet headers and retains cards with identical balances', () => {
  let id = 0;
  const rows = previewGiftRows(
    'Balance\tVendor\tCurrency\tNickname\tExpiry date\n25.50\tAmazon.com\tUSD\tBirthday\t\n25.50\tAMZN\tUSD\t\t\n4.95\tAmazon\tCAD\t\t2025-07-04',
    '2026-12-26', () => `gift-${++id}`,
  );
  const cards = rows.flatMap((row) => row.gift ?? []);
  assert.equal(cards.length, 3);
  const groups = groupGifts(cards, '2026-12-27');
  assert.equal(groups.length, 1);
  assert.equal(groups[0].cards.length, 3);
  assert.equal(groups[0].totals.get('USD'), decimalUnits('51'));
  assert.equal(walletTotals(groups).get('CAD'), 0n);
  assert.equal(groups[0].cards[2].amount, decimalUnits('4.95'));
  assert.equal(groups[0].cards[2].expired, true);
  assert.deepEqual(mergeGiftRows(cards, cards), cards);
});

test('bulk entry previews quoted CSV, keeps distinct merchants, and identifies invalid rows', () => {
  const rows = previewGiftRows('"Books, Inc.","$1,001.01"\nStarbucks,10\nTarget,oops', '2026-12-26', () => 'gift-id');
  assert.equal(rows[0].gift?.merchant, 'Books, Inc.');
  assert.equal(rows[0].gift?.history[0].amount, '1001.01');
  assert.equal(rows[1].recognized, true);
  assert.match(rows[2].issue ?? '', /Check the merchant/);
});
