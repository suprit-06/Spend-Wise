import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
let tail = Promise.resolve();
Object.defineProperty(globalThis, 'navigator', { value: { locks: { request: (_, fn) => { const next = tail.then(fn); tail = next.catch(() => {}); return next; } } } });
const data = new Map();
globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
globalThis.sessionStorage = { getItem: () => null };
const { registerUser, getAccounts } = await import('../src/finance.js');
const form = email => ({name:'Example', email, phone:'123', password:'test password'});
test('parallel distinct registrations retain both accounts', async () => {
  data.clear();
  await Promise.all([registerUser(form('a@example.com')), registerUser(form('b@example.com'))]);
  assert.equal(getAccounts().length, 2);
});
test('parallel normalized duplicate registrations create only one', async () => {
  data.clear();
  const results = await Promise.allSettled([registerUser(form(' A@example.com ')), registerUser(form('a@example.com'))]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(getAccounts().length, 1);
});
