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
