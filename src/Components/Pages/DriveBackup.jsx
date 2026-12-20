import { useEffect, useRef, useState } from "react";
import { CloudUpload } from "lucide-react";
import { getBackupRecords, restoreBackupRecords, validateBackupRecords } from "../../finance";
import { getClerkStorageId } from "../../clerkStorage";
import { encryptBackup, decryptBackup, generateBackupRecoveryKey, maxBackupFileBytes } from "../../backupCrypto";
import { connectDrive, downloadLatestBackup, loadDriveIdentity, uploadBackup } from "../../driveBackup";
import { confirmAction } from "./confirmAction.js";

const actionLabels = {
  "drive-export": "Back up to Google Drive",
  "drive-restore": "Restore from Google Drive",
  "file-export": "Export backup file",
  "file-import": "Import backup file",
};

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
  const opener = useRef(null);
  const lastBackupKey = useRef(null);
  const passphraseInput = useRef(null);
  const [keyMethod, setKeyMethod] = useState("generated");
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState("");
  const [file, setFile] = useState(null);
  const [showPassphrase, setShowPassphrase] = useState(false);
  const restoring = mode === "drive-restore" || mode === "file-import";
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

  useEffect(() => {
    if (mode === "file-import" && !file) fileInput.current?.focus();
    else if (mode) passphraseInput.current?.focus();
  }, [mode, file]);

  function chooseAction(event) {
    opener.current = event.currentTarget;
    const action = event.currentTarget.value;
    const previous = action.endsWith("-export") ? lastBackupKey.current : null;
    setMode(action);
    setFile(null);
    setKeyMethod(previous?.method ?? "generated");
    setPassphrase(previous?.value ?? "");
    setCopied(false);
    setShowPassphrase(false);
    setError("");
    setStatus("");
  }

  function closeAction() {
    setMode("");
    setFile(null);
    setPassphrase("");
    setShowPassphrase(false);
    setCopied(false);
    setError("");
    opener.current?.focus();
  }

  function selectKeyMethod(method) {
    setKeyMethod(method);
    setPassphrase(method === "generated" ? generateBackupRecoveryKey() : "");
    setShowPassphrase(false);
    setCopied(false);
    setError("");
  }

  async function copyRecoveryKey() {
    try {
      await navigator.clipboard.writeText(passphrase);
      setCopied(true);
    } catch {
      setShowPassphrase(true);
      setError("Clipboard access was unavailable. Select and copy the recovery key.");
    }
  }

  function checkPassphrase(restore) {
    setError("");
    setStatus("");
    if (!restore && keyMethod === "generated" && !passphrase) {
      setError("Generate a recovery key and save it before creating the backup.");
      return false;
    }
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

  async function runBackup(event) {
    event.preventDefault();
    if (busy || !checkPassphrase(restoring)) return;
    if (mode === "file-import" && !file) {
      setError("Choose a SpendWise backup file.");
      fileInput.current?.focus();
      return;
    }
    setBusy(true);

    try {
      const token = mode.startsWith("drive-") ? await connectDrive(clientId) : null;
      if (restoring) {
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
        lastBackupKey.current = { value: passphrase, method: keyMethod };
      }
      closeAction();
    } catch (problem) {
      setError(problem.message || "Backup could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sw-setting-row sw-backup-row">
      <div className="sw-icon"><CloudUpload size={21} aria-hidden="true" /></div>
      <div className="sw-setting-text">
        <h4>Backup and restore</h4>
        {!userId ? (
          <p>Backup and restore are available with Clerk sign-in.</p>
        ) : (
          <div className="sw-form">
            <p>Create an encrypted backup or restore one on this device.</p>
            <div className="sw-inline-form sw-backup-actions" role="group" aria-label="Choose a backup or restore action">
              {Object.entries(actionLabels).filter(([action]) => clientId || !action.startsWith("drive-")).map(([action, label]) => (
                <button
                  key={action}
                  type="button"
                  value={action}
                  className={action === "drive-export" ? "sw-primary" : "sw-secondary"}
                  disabled={busy || (action.startsWith("drive-") && !ready)}
                  aria-expanded={mode === action}
                  onClick={mode === action ? closeAction : chooseAction}
                >
                  {label}
                </button>
              ))}
            </div>
            {!clientId && <p>Google Drive is unavailable here. You can still use a backup file.</p>}
            {driveError && <p className="auth-error" role="alert">{driveError}</p>}
            {mode && (
              <form className="sw-form" onSubmit={runBackup} aria-label={actionLabels[mode]}>
                {mode === "file-import" && (
                  <>
                    <label htmlFor="drive-backup-file">Choose your backup file</label>
                    <input
                      id="drive-backup-file"
                      ref={fileInput}
                      type="file"
                      accept=".json,application/json"
                      disabled={busy}
                      onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                    />
                  </>
                )}
                {!restoring && (
                  <div className="sw-inline-form sw-backup-actions" role="group" aria-label="Backup protection">
                    <button type="button" className="sw-secondary" disabled={busy || (keyMethod === "generated" && Boolean(passphrase))} onClick={() => selectKeyMethod("generated")}>
                      Generate recovery key
                    </button>
                    <button type="button" className="sw-secondary" disabled={busy} aria-pressed={keyMethod === "custom"} onClick={() => selectKeyMethod("custom")}>
                      Use my own passphrase
                    </button>
                  </div>
                )}
                {(restoring ? mode !== "file-import" || file : keyMethod === "custom" || passphrase) && (
                  <>
                    <label htmlFor="drive-backup-passphrase">{restoring ? "Recovery key or backup passphrase" : keyMethod === "generated" ? "Recovery key" : "Backup passphrase"}</label>
                    <div className="sw-backup-passphrase">
                      <input
                        id="drive-backup-passphrase"
                        ref={passphraseInput}
                        type={showPassphrase ? "text" : "password"}
                        name="spendwise-backup-key"
                        autoComplete={restoring ? "section-backup current-password" : "section-backup new-password"}
                        readOnly={!restoring && keyMethod === "generated"}
                        aria-describedby="drive-backup-hint"
                        value={passphrase}
                        onChange={(event) => setPassphrase(event.target.value)}
                        disabled={busy}
                      />
                      <button type="button" className="sw-secondary" disabled={busy} onClick={() => setShowPassphrase(!showPassphrase)}>
                        {showPassphrase ? "Hide key" : "Show key"}
                      </button>
                    </div>
                    {!restoring && keyMethod === "generated" && (
                      <div className="sw-inline-form sw-backup-actions">
                        <button type="button" className="sw-secondary" disabled={busy} onClick={copyRecoveryKey}>
                          Copy recovery key
                        </button>
                        {copied && <span role="status">Recovery key copied.</span>}
                      </div>
                    )}
                    <p id="drive-backup-hint">
                      {restoring
                        ? "Enter the recovery key or passphrase you used to create this backup."
                        : keyMethod === "generated"
                          ? "Save this recovery key in your password manager before creating the backup. You’ll need it to restore."
                          : "Use at least 12 characters. Save this passphrase so you can restore later."}
                    </p>
                  </>
                )}
                <div className="sw-inline-form sw-backup-actions">
                  <button type="submit" className="sw-primary" disabled={busy || (mode === "file-import" && !file) || (!restoring && keyMethod === "generated" && !passphrase)}>
                    {restoring ? "Review backup" : mode === "file-export" ? "Download backup" : "Save to Google Drive"}
                  </button>
                  <button type="button" className="sw-secondary" disabled={busy} onClick={closeAction}>Cancel</button>
                </div>
              </form>
            )}
            {restoring && (
              <details>
                <summary>Lost your recovery key or passphrase?</summary>
                <p>Check your password manager for the original recovery key or passphrase. If your records are still available on another device, use that device to create a new backup with a new passphrase.</p>
              </details>
            )}
            {busy && <p role="status">{restoring ? "Reading your backup." : "Creating your backup."}</p>}
            {status && <p role="status">{status}</p>}
            {error && <p className="auth-error" role="alert">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
