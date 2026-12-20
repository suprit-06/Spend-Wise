const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const version = 1;
const iterations = 600_000;
const maxBytes = 8 * 1024 * 1024;
export const maxBackupFileBytes = 12 * 1024 * 1024;
const additionalData = encoder.encode("SpendWise Drive backup v1");

function toBase64(bytes) {
  const parts = [];
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    parts.push(String.fromCharCode(...bytes.subarray(offset, offset + 8192)));
  }
  return btoa(parts.join(""));
}

export function generateBackupRecoveryKey() {
  const random = crypto.getRandomValues(new Uint8Array(24));
  return toBase64(random).replaceAll("+", "-").replaceAll("/", "_");
}

function fromBase64(value) {
  if (typeof value !== "string" || value.length > Math.ceil(maxBytes * 4 / 3) + 4) {
    throw new Error("Invalid backup encoding.");
  }
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

async function deriveKey(passphrase, salt, usage) {
  const material = await crypto.subtle.importKey(
    "raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    material, { name: "AES-GCM", length: 256 }, false, [usage]
  );
}

export async function encryptBackup(payload, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = encoder.encode(JSON.stringify(payload));
  if (plaintext.length + 16 > maxBytes) throw new Error("This backup exceeds 8 MB.");
  const key = await deriveKey(passphrase, salt, "encrypt");
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData }, key, plaintext);
  return { version, salt: toBase64(salt), iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(ciphertext)) };
}

export async function decryptBackup(envelope, passphrase) {
  if (envelope?.version !== version) throw new Error("This backup version is unsupported.");
  try {
    const salt = fromBase64(envelope.salt);
    const iv = fromBase64(envelope.iv);
    const ciphertext = fromBase64(envelope.ciphertext);
    if (salt.length !== 16 || iv.length !== 12 || ciphertext.length > maxBytes) throw new Error();
    const key = await deriveKey(passphrase, salt, "decrypt");
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData }, key, ciphertext);
    return JSON.parse(decoder.decode(plaintext));
  } catch {
    throw new Error("The passphrase is incorrect or this backup is damaged.");
  }
}
