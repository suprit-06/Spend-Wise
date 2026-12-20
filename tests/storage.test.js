import { test } from 'node:test';
import assert from 'node:assert/strict';
const values = new Map();
globalThis.localStorage = { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) };
globalThis.sessionStorage = { getItem: () => 'u1' };
const f = await import('../src/finance.js');
const key = 'spendwise_u1_transactions';
function setup() { values.clear(); values.set('spendwise_accounts', JSON.stringify([{id:'u1',email:'a@example.com',salt:'s',passwordHash:'h'}])); }
for (const bad of ['{', '{}']) test(`unreadable ${bad} is preserved`, () => {
  setup(); values.set(key,bad);
  assert.throws(() => f.getTransactions());
  assert.throws(() => f.saveData('transactions', []));
  assert.throws(() => f.removeData('transactions'));
  assert.equal(values.get(key),bad);
});
test('legacy numeric string is read without rewriting original', () => {
  setup(); const raw = JSON.stringify([{id:'t',title:'Old',category:'Food',date:'2024-01-01',type:'expense',amount:'12'}]);
  values.set(key,raw); assert.equal(f.getTransactions()[0].amount,12); assert.equal(values.get(key),raw);
});
test('totals and INR formatting', () => {
  assert.deepEqual(f.getSummary([{type:'income',amount:100},{type:'expense',amount:35}]), {income:100,expenses:35,balance:65});
  assert.equal(f.formatMoney(123456.78),'₹1,23,456.78');
});

test('Clerk storage scopes isolate accounts and keep legacy records intact', async () => {
  const { setClerkStorageId } = await import('../src/clerkStorage.js');
  setup();
  const legacy = { id: 'legacy', title: 'Legacy', category: 'Food', date: '2026-01-01', type: 'expense', amount: 12 };
  const record = { ...legacy, id: 'clerk', title: 'Clerk' };
  values.set(key, JSON.stringify([legacy]));

  try {
    setClerkStorageId('user_first');
    assert.deepEqual(f.getTransactions(), []);
    f.saveData('transactions', [record]);
    setClerkStorageId('user_second');
    assert.deepEqual(f.getTransactions(), []);
    setClerkStorageId(null);
    assert.deepEqual(f.getTransactions(), []);
    assert.throws(() => f.saveData('transactions', []));
    setClerkStorageId('user_first');
    assert.deepEqual(f.getTransactions(), [record]);
  } finally {
    setClerkStorageId(undefined);
  }

  assert.deepEqual(f.getTransactions(), [legacy]);
});

test('restore validates all records, switches them together, and preserves data on a failed write', async () => {
  const { setClerkStorageId } = await import('../src/clerkStorage.js');
  setup();
  const id = 'user_backup';
  const previous = { id: 'previous', title: 'Previous', category: 'Food', date: '2026-01-01', type: 'expense', amount: 12 };
  const restored = { ...previous, id: 'backup', title: 'Restored' };
  const records = { transactions: [restored], budgets: [], goals: [], transactionCategories: ['Travel'], preferences: {} };
  const originalSetItem = localStorage.setItem;
  try {
    setClerkStorageId(id);
    f.saveData('transactions', [previous]);
    assert.throws(() => f.restoreBackupRecords(id, { ...records, goals: {} }), /unsupported/);
    localStorage.setItem = (key, value) => {
      if (key.endsWith('_activeBackup')) throw new Error('storage failure');
      originalSetItem(key, value);
    };
    assert.throws(() => f.restoreBackupRecords(id, records), /storage failure/);
    assert.deepEqual(f.getTransactions(), [previous]);
    localStorage.setItem = originalSetItem;
    f.restoreBackupRecords(id, records);
    assert.deepEqual(f.getBackupRecords(id), records);
    setClerkStorageId('user_other');
    assert.deepEqual(f.getTransactions(), []);
    assert.throws(() => f.restoreBackupRecords(id, records), /account changed/);
  } finally {
    localStorage.setItem = originalSetItem;
    setClerkStorageId(undefined);
  }
});
