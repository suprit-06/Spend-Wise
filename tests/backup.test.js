import { test } from "node:test";
import assert from "node:assert/strict";
import { encryptBackup, decryptBackup, generateBackupRecoveryKey } from "../src/backupCrypto.js";

test("backup payload round trips and wrong passphrases are rejected", async () => {
  const original = { userId: "user_qa", records: { transactions: [{ title: "Sample purchase ₹" }] } };
  const passphrase = "a synthetic backup phrase";
  const encoded = await encryptBackup(original, passphrase);
  assert.doesNotMatch(JSON.stringify(encoded), /Sample purchase|user_qa/);
  assert.deepEqual(await decryptBackup(encoded, passphrase), original);
  await assert.rejects(() => decryptBackup(encoded, "wrong test passphrase"), /incorrect or.*damaged/);
  const altered = { ...encoded, ciphertext: (encoded.ciphertext[0] === "A" ? "B" : "A") + encoded.ciphertext.slice(1) };
  await assert.rejects(() => decryptBackup(altered, passphrase), /incorrect or.*damaged/);
});

test("generated recovery keys restore backups without exposing the key", async () => {
  const key = generateBackupRecoveryKey();
  const otherKey = generateBackupRecoveryKey();
  assert.match(key, /^[A-Za-z0-9_-]{32}$/);
  assert.notEqual(key, otherKey);
  const payload = { userId: "user_qa", records: { transactions: [] } };
  const envelope = await encryptBackup(payload, key);
  assert.ok(!JSON.stringify(envelope).includes(key));
  assert.deepEqual(await decryptBackup(envelope, key), payload);
  await assert.rejects(() => decryptBackup(envelope, otherKey), /incorrect or.*damaged/);
});

test("Drive uploads and reads encrypted backups from appDataFolder", async (t) => {
  const { uploadBackup, downloadLatestBackup } = await import("../src/driveBackup.js");
  const requests = [];
  const opaque = { version: 1, ciphertext: "encrypted-sample" };
  t.mock.method(globalThis, "fetch", async (url, options) => {
    requests.push({ url: new URL(url), options });
    if (options.method === "POST") return Response.json({ id: "backup-test" });
    if (new URL(url).searchParams.get("alt") === "media") return Response.json(opaque);
    return Response.json({ files: [{ id: "backup-test", size: "128" }] });
  });

  await uploadBackup("user_backup_test", opaque, "test-token");
  assert.deepEqual(await downloadLatestBackup("user_backup_test", "test-token"), opaque);
  const [write, list, download] = requests;
  assert.equal(write.url.searchParams.get("uploadType"), "multipart");
  assert.match(write.options.body, /"parents":\["appDataFolder"\]/);
  assert.doesNotMatch(write.options.body, /user_backup_test/);
  assert.equal(list.url.searchParams.get("spaces"), "appDataFolder");
  assert.equal(list.url.searchParams.get("orderBy"), "createdTime desc");
  assert.equal(download.url.pathname, "/drive/v3/files/backup-test");
  assert(requests.every(({ options }) => options.headers.Authorization === "Bearer test-token"));
});
