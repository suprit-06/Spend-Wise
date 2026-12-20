import { useEffect, useRef, useState } from "react";
import { CloudUpload } from "lucide-react";
import { getBackupRecords, restoreBackupRecords, validateBackupRecords } from "../../finance";
import { getClerkStorageId } from "../../clerkStorage";
import { encryptBackup, decryptBackup, maxBackupFileBytes } from "../../backupCrypto";
import { connectDrive, downloadLatestBackup, loadDriveIdentity, uploadBackup } from "../../driveBackup";
import { confirmAction } from "./confirmAction.js";

const clientId = import.meta.env.VITE_GOOGLE_DRIVE_CLIENT_ID?.trim();

function downloadFile(envelope) {
  const blob = new Blob([JSON.stringify(envelope)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "SpendWise-encrypted-backup.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DriveBackup({ userId }) {
  const fileInput = useRef(null);
  const [ready, setReady] = useState(false);
  const [driveError, setDriveError] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId || !clientId) return;
    let active = true;
    loadDriveIdentity().then(
      () => { if (active) setReady(true); },
      (problem) => { if (active) setDriveError(problem.message); }
    );
    return () => { active = false; };
  }, [userId]);

  function checkPassphrase(restore) {
    setError("");
    setStatus("");
    if (!passphrase || (!restore && passphrase.length < 12)) {
      setError(restore ? "Enter your backup passphrase." : "Use a backup passphrase with at least 12 characters.");
      return false;
    }
    return true;
  }

  async function restoreEnvelope(envelope) {
    const payload = await decryptBackup(envelope, passphrase);
    if (payload?.userId !== userId) throw new Error("This backup belongs to another SpendWise account.");
    const records = payload.records;
    validateBackupRecords(records);
    const date = new Date(payload.createdAt);
    if (!Number.isFinite(date.getTime())) throw new Error("The backup date is unreadable.");
    const confirmed = await confirmAction({
      title: "Restore this backup?",
      message: `Backup from ${date.toLocaleString()}. It contains ${records.transactions.length} transactions, ${records.budgets.length} budgets and ${records.goals.length} goals. Restoring will replace the records and preferences on this device.`,
      confirmLabel: "Restore backup",
      danger: true,
    });
    if (!confirmed) {
      setStatus("Restore cancelled.");
      return;
    }
    restoreBackupRecords(userId, records);
    window.location.reload();
  }

  async function runBackup(mode, file) {
    const restore = mode === "drive-restore" || mode === "file-import";
    if (!checkPassphrase(restore)) return;
    setBusy(true);

    try {
      const token = mode.startsWith("drive-") ? await connectDrive(clientId) : null;
      if (restore) {
        let envelope;
        if (file) {
          if (file.size > maxBackupFileBytes) throw new Error("This backup is too large to restore.");
          try {
            envelope = JSON.parse(await file.text());
          } catch {
            throw new Error("Choose a valid encrypted SpendWise backup file.");
          }
        } else {
          envelope = await downloadLatestBackup(userId, token);
        }
        await restoreEnvelope(envelope);
      } else {
        const payload = { userId, createdAt: new Date().toISOString(), records: getBackupRecords(userId) };
        const envelope = await encryptBackup(payload, passphrase);
        if (getClerkStorageId() !== userId) throw new Error("Your account changed. Sign in again.");
        if (token) {
          await uploadBackup(userId, envelope, token);
          setStatus("Encrypted backup saved to Google Drive.");
        } else {
          downloadFile(envelope);
          setStatus("Encrypted backup file prepared for download.");
        }
      }
      setPassphrase("");
    } catch (problem) {
      setError(problem.message || "Backup could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  function importFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void runBackup("file-import", file);
  }

  return (
    <div className="sw-setting-row">
      <div className="sw-icon"><CloudUpload size={21} aria-hidden="true" /></div>
      <div className="sw-setting-text">
        <h4>Backup and restore</h4>
        {!userId ? (
          <p>Backup and restore are available with Clerk sign-in.</p>
        ) : (
          <div className="sw-form">
            <label htmlFor="drive-backup-passphrase">Backup passphrase</label>
            <input
              id="drive-backup-passphrase"
              type="password"
              autoComplete="off"
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              disabled={busy}
            />
            <p>Keep your passphrase safe. Sign in to the same SpendWise account on another device to restore.</p>
            <div className="sw-inline-form" role="group" aria-label="Backup file actions">
              <button type="button" className="sw-secondary" disabled={busy} onClick={() => runBackup("file-export")}>
                Export backup file
              </button>
              <button type="button" className="sw-secondary" disabled={busy} onClick={() => {
                if (checkPassphrase(true)) fileInput.current.click();
              }}>
                Import backup file
              </button>
              <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={importFile} />
            </div>
            {clientId ? (
              <div className="sw-inline-form" role="group" aria-label="Google Drive backup actions">
                <button type="button" className="sw-primary" disabled={!ready || busy} onClick={() => runBackup("drive-export")}>
                  Back up to Google Drive
                </button>
                <button type="button" className="sw-secondary" disabled={!ready || busy} onClick={() => runBackup("drive-restore")}>
                  Restore from Google Drive
                </button>
              </div>
            ) : <p>Google Drive backup is unavailable on this deployment. You can still export or import a file.</p>}
            {driveError && <p className="auth-error" role="alert">{driveError}</p>}
            {busy && <p role="status">Working on your backup…</p>}
            {status && <p role="status">{status}</p>}
            {error && <p className="auth-error" role="alert">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
