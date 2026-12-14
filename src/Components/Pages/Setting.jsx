import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  LogOut,
  Moon,
  Sun,
  Wallet,
  ShieldCheck,
  Download,
  Trash2,
  UserX,
  X,
  LoaderCircle,
} from "lucide-react";
import {
  getData,
  saveData,
  removeData,
  getCurrentUser,
  deleteUser,
  logoutUser,
} from "../../finance";
import FormDialog from "./FormDialog";
import { confirmAction } from "./confirmAction.js";
import { getTheme, saveTheme } from "../../theme";
import "./Home.css";

const Setting = () => {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(getTheme);
  const [themeError, setThemeError] = useState("");

  const changeTheme = (event) => {
    const nextTheme = event.target.value;

    try {
      saveTheme(nextTheme);
      setTheme(nextTheme);
      setThemeError("");
    } catch {
      setThemeError("Couldn’t save the appearance preference.");
    }
  };

  const handleSignOut = async () => {
    const confirmed = await confirmAction({
      title: "Sign out?",
      message: "You can sign back in whenever you’re ready.",
      confirmLabel: "Sign out",
    });

    if (!confirmed) return;

    logoutUser();
    navigate("/login", { replace: true });
  };

  const [preferences, setPreferences] = useState(() =>
    getData("preferences", { notifications: false })
  );
  const [showDelete, setShowDelete] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const toggleNotifications = () => {
    const updated = {
      ...preferences,
      notifications: !preferences.notifications,
    };

    setPreferences(updated);
    saveData("preferences", updated);
  };

  const exportData = () => {
    const data = {
      profile: getCurrentUser(),
      transactions: getData("transactions"),
      budgets: getData("budgets"),
      goals: getData("goals"),
      preferences,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "SpendWise-backup.json";
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("Financial backup generated.");
  };

  const clearData = async () => {
    const confirmed = await confirmAction({
      title: "Clear financial records?",
      message: "This deletes all your transactions, budgets, and savings goals.",
      confirmLabel: "Clear records",
      danger: true,
    });

    if (!confirmed) return;

    ["transactions", "budgets", "goals"].forEach(removeData);
    setMessage("Your financial records have been cleared.");
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await deleteUser(password);
      navigate("/register", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-settings">
      <section className="sw-card">
        <span className="eyebrow">PERSONAL PREFERENCES</span>
        <h3>Preferences</h3>

        <div className="sw-setting-row">
          <div className="sw-icon" aria-hidden="true">
            {theme === "dark" ? <Moon size={21} /> : <Sun size={21} />}
          </div>
          <div className="sw-setting-text">
            <h4><label htmlFor="settings-theme">Appearance</label></h4>
          </div>
          <select id="settings-theme" value={theme} onChange={changeTheme}>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>

        {themeError && <p className="auth-error" role="alert">{themeError}</p>}

        <div className="sw-setting-row">
          <div className="sw-icon">
            <Bell size={21} />
          </div>
          <div className="sw-setting-text">
            <h4>Notifications</h4>
            <p>Save your preference for future reminders.</p>
          </div>
          <button
            role="switch"
            aria-checked={preferences.notifications}
            aria-label="Notification preference"
            className={`sw-switch ${preferences.notifications ? "enabled" : ""}`}
            onClick={toggleNotifications}
          >
            <span />
          </button>
        </div>

        <div className="sw-setting-row">
          <div className="sw-icon">
            <Wallet size={21} />
          </div>
          <div className="sw-setting-text">
            <h4>Currency</h4>
            <p>Indian Rupee</p>
          </div>
          <span className="currency-label">INR ₹</span>
        </div>
      </section>

      <section className="sw-card">
        <span className="eyebrow">YOUR DATA, YOUR CONTROL</span>
        <h3>Privacy and data</h3>

        <div className="sw-setting-row">
          <div className="sw-icon">
            <ShieldCheck size={21} />
          </div>
          <div className="sw-setting-text">
            <h4>Local data storage</h4>
            <p>Financial records are stored in your browser.</p>
          </div>
        </div>

        <div className="sw-setting-row">
          <div className="sw-icon">
            <Download size={21} />
          </div>
          <div className="sw-setting-text">
            <h4>Export financial data</h4>
            <p>Download a JSON backup of your account records.</p>
          </div>
          <button className="sw-secondary" onClick={exportData}>
            Export
          </button>
        </div>

        <div className="sw-setting-row">
          <div className="sw-icon">
            <Trash2 size={21} />
          </div>
          <div className="sw-setting-text">
            <h4>Clear financial data</h4>
            <p>Remove transactions, budgets and savings goals.</p>
          </div>
          <button className="sw-danger" onClick={clearData}>
            Clear data
          </button>
        </div>

        {message && <div className="auth-success">{message}</div>}
      </section>

      <section className="sw-card">
        <h3>Sign out</h3>
        <div className="sw-setting-row">
          <div className="sw-icon" aria-hidden="true"><LogOut size={21} /></div>
          <div className="sw-setting-text">
            <p>Sign out of SpendWise on this device.</p>
          </div>
          <button
            type="button"
            className="sw-secondary"
            onClick={handleSignOut}
          >
            Sign out
          </button>
        </div>
      </section>

      <section className="sw-card profile-danger-zone">
        <span className="eyebrow">ACCOUNT MANAGEMENT</span>
        <h3>Delete account</h3>

        <div className="sw-setting-row">
          <div className="sw-icon danger-icon">
            <UserX size={21} />
          </div>
          <div className="sw-setting-text">
            <h4>Permanently delete account</h4>
            <p>
              Your account and associated financial records will be permanently
              removed from this browser.
            </p>
          </div>

          <button
            className="sw-danger"
            onClick={() => {
              setPassword("");
              setError("");
              setShowDelete(true);
            }}
          >
            Delete account
          </button>
        </div>
      </section>

      {showDelete && (
        <FormDialog
          titleId="delete-account-title"
          onCancel={() => { if (!loading) setShowDelete(false); }}
        >
          <div className="sw-toolbar">
            <h3 id="delete-account-title">Delete your account?</h3>
            <button
              className="sw-icon-button"
              aria-label="Close"
              onClick={() => setShowDelete(false)}
              disabled={loading}
            >
              <X size={21} />
            </button>
          </div>

          <p>
            This action cannot be undone. Enter your password to confirm
            account deletion.
          </p>

          <form className="sw-form" onSubmit={handleDeleteAccount}>
            <label htmlFor="delete-password">Confirm password</label>
            <input
              id="delete-password"
              data-initial-focus
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && <div className="auth-error">{error}</div>}

            <button type="submit" className="sw-danger" disabled={loading}>
              {loading ? (
                <>
                  <LoaderCircle size={18} className="auth-spinner" />
                  Deleting...
                </>
              ) : (
                "Permanently delete account"
              )}
            </button>

            <button
              type="button"
              className="sw-secondary"
              disabled={loading}
              onClick={() => setShowDelete(false)}
            >
              Cancel
            </button>
          </form>
        </FormDialog>
      )}
    </div>
  );
};

export default Setting;