import { maxBackupFileBytes } from "./backupCrypto.js";

const scope = "https://www.googleapis.com/auth/drive.appdata";
const drive = "https://www.googleapis.com/drive/v3";
const upload = "https://www.googleapis.com/upload/drive/v3";
let scriptLoad;

export function loadDriveIdentity() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!scriptLoad) {
    scriptLoad = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        scriptLoad = undefined;
        reject(new Error("Google Drive sign-in could not load."));
      };
      document.head.append(script);
    });
  }
  return scriptLoad;
}

export function connectDrive(clientId) {
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope,
      include_granted_scopes: false,
      callback: (result) => {
        if (result.error || !result.access_token || !result.scope?.split(" ").includes(scope)) {
          reject(new Error("Google Drive backup access was not granted."));
          return;
        }
        resolve(result.access_token);
      },
      error_callback: () => reject(new Error("Google Drive sign-in was closed or blocked.")),
    });
    client.requestAccessToken({ prompt: "select_account" });
  });
}

async function driveRequest(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${token}` },
  });
  if (response.status === 429 || response.status === 403) {
    const body = await response.clone().json().catch(() => null);
    const limits = ["rateLimitExceeded", "userRateLimitExceeded", "dailyLimitExceeded", "quotaExceeded", "storageQuotaExceeded"];
    if (response.status === 429 || body?.error?.errors?.some(({ reason }) => limits.includes(reason))) {
      throw new Error("Google Drive reached a usage or storage limit. Use a backup file now or try Drive again later.");
    }
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error("Google Drive access expired or was denied. Connect again and retry.");
  }
  if (!response.ok) throw new Error("Google Drive could not complete the request.");
  return response;
}

async function backupName(userId) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(userId));
  return "SpendWise-" + Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("") + ".json";
}

export async function uploadBackup(userId, envelope, token) {
  const boundary = crypto.randomUUID();
  const metadata = { name: await backupName(userId), parents: ["appDataFolder"], mimeType: "application/json" };
  const body = [
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}`,
    `\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(envelope)}`,
    `\r\n--${boundary}--\r\n`,
  ].join("");
  await driveRequest(upload + "/files?uploadType=multipart", token, {
    method: "POST",
    headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
    body,
  });
}

export async function downloadLatestBackup(userId, token) {
  const name = await backupName(userId);
  const query = new URLSearchParams({
    spaces: "appDataFolder",
    q: `name = '${name}' and trashed = false`,
    orderBy: "createdTime desc",
    pageSize: "1",
    fields: "nextPageToken,files(id,size)",
  });

  let file;
  do {
    const response = await driveRequest(drive + "/files?" + query, token);
    const { files, nextPageToken } = await response.json();
    file = files?.[0];
    if (!nextPageToken || file) break;
    query.set("pageToken", nextPageToken);
  } while (!file);
  if (!file) throw new Error("No backup for this SpendWise account was found in the selected Google Drive.");
  if (!file.size || Number(file.size) > maxBackupFileBytes) throw new Error("This backup is too large to restore.");
  const response = await driveRequest(drive + "/files/" + encodeURIComponent(file.id) + "?alt=media", token);
  return response.json();
}
