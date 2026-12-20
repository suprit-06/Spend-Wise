import React, { useState } from "react";
import { UserProfile } from "@clerk/react";
import { useClerkAccount } from "../../clerkAccount";
import { useSearchParams } from "react-router-dom";
import {
  UserRound,
  Mail,
  Phone,
  Settings,
  ShieldCheck,
  Wallet,
  List,
  Target,
  Save,
  LayoutGrid,
  CalendarDays,
  Clock,
  Monitor,
} from "lucide-react";
import {
  getCurrentUser,
  updateUser,
  getTransactions,
  getSummary,
  getData,
} from "../../finance";
import BalanceAmount from "./BalanceAmount";
import Setting from "./Setting";
import "./Home.css";

function getDeviceLabel() {
  const agent = navigator.userAgent;
  const platform = navigator.userAgentData?.platform;
  if (/iPad/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) return "iPad";
  if (/iPhone/.test(agent)) return "iPhone";
  if (/Android/.test(agent)) return /Mobile/.test(agent) ? "Android phone" : "Android tablet";
  if (/CrOS/.test(agent)) return "Chromebook";
  if (/Windows/.test(agent)) return "Windows device";
  if (/Macintosh/.test(agent)) return "Mac";
  if (/Linux/.test(agent)) return "Linux device";
  return platform || "Unknown device";
}

const Profile = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "overview";

  const clerkAccount = useClerkAccount();
  const [localUser, setUser] = useState(() => clerkAccount ? null : getCurrentUser());
  const user = clerkAccount?.profile ?? localUser;
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const loginTime = clerkAccount ? clerkAccount.sessionStartedAt : sessionStorage.getItem("spendwise_login_time");
  const loginDate = loginTime ? new Date(loginTime) : null;
  const loginLabel = loginDate && Number.isFinite(loginDate.getTime())
    ? loginDate.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
    : "Unavailable";

  const transactions = getTransactions();
  const { balance } = getSummary(transactions);
  const goals = getData("goals");

  const handleUpdate = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (form.name.trim().length < 2) {
      setError("Please enter a valid name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      setError("Please enter a valid mobile number.");
      return;
    }

    try {
      const updated = await updateUser(form);
      setUser(updated);
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user) return null;

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  const memberSince = new Date(user.createdAt).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "personal", label: "Personal information", icon: UserRound },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <main className="sw-page profile-page">
      <header className="sw-header">
        <div>
          <span className="eyebrow">YOUR PERSONAL SPACE</span>
          <h1>My profile<span>.</span></h1>
          <p>Manage your account and make SpendWise yours.</p>
        </div>
      </header>

      <section className="profile-banner">
        <div className="profile-banner-decoration" />

        <div className="profile-avatar">{initials}</div>

        <div className="profile-banner-info">
          <span className="profile-member-label">SPENDWISE MEMBER</span>
          <h2>{user.name}</h2>
          <p>
            <Mail size={15} />
            {user.email}
          </p>

          <span className="profile-active">
            <i />
            Active account
          </span>
        </div>

        <div className="profile-banner-right">
          <ShieldCheck size={35} strokeWidth={1.2} />
          <span>YOUR PERSONAL ACCOUNT</span>
        </div>
      </section>

      <div className="profile-tabs">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={
              activeTab === id ? "profile-tab active" : "profile-tab"
            }
            onClick={() => setSearchParams({ tab: id })}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <div className="profile-tab-content">
          <div className="sw-grid-3">
            <article className="sw-card profile-stat">
              <div className="sw-icon">
                <Wallet size={22} />
              </div>
              <p>Available balance</p>
              <BalanceAmount amount={balance} />
            </article>

            <article className="sw-card profile-stat">
              <div className="sw-icon">
                <List size={22} />
              </div>
              <p>Total transactions</p>
              <h2>{transactions.length}</h2>
            </article>

            <article className="sw-card profile-stat">
              <div className="sw-icon">
                <Target size={22} />
              </div>
              <p>Savings goals</p>
              <h2>{goals.length}</h2>
            </article>
          </div>

          <div className="sw-grid-2">
            <section className="sw-card">
              <h3>Account information</h3>

              <div className="profile-detail-row">
                <CalendarDays size={19} />
                <div>
                  <small>Member since</small>
                  <p>{memberSince}</p>
                </div>
              </div>

              <div className="profile-detail-row">
                <Mail size={19} />
                <div>
                  <small>Email address</small>
                  <p>{user.email}</p>
                </div>
              </div>

              <div className="profile-detail-row">
                <Phone size={19} />
                <div>
                  <small>Mobile number</small>
                  <p>{user.phone ? (clerkAccount ? user.phone : `+91 ${user.phone}`) : "Unavailable"}</p>
                </div>
              </div>
            </section>

            <section className="sw-card sw-sage" aria-labelledby="profile-activity">
              <h3 id="profile-activity">Activity</h3>

              <div className="profile-detail-row">
                <Clock size={19} aria-hidden="true" />
                <div>
                  <small>Login time</small>
                  <p>{loginLabel}</p>
                </div>
              </div>

              <div className="profile-detail-row">
                <Monitor size={19} aria-hidden="true" />
                <div>
                  <small>Device</small>
                  <p>{getDeviceLabel()}</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {activeTab === "personal" && clerkAccount && <UserProfile routing="hash" />}

      {activeTab === "personal" && !clerkAccount && (
        <section className="sw-card profile-tab-content">
          <h3>Personal information</h3>
          <p>Update your personal account details.</p>

          <form className="sw-form profile-edit-form" onSubmit={handleUpdate}>
            <label htmlFor="profile-name">Full name</label>
            <input
              id="profile-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />

            <label>Email address</label>
            <input type="email" value={user.email} readOnly />
            <small>Email is used as your account identifier.</small>

            <label htmlFor="profile-phone">Mobile number</label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={10}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />

            {message && <div className="auth-success">{message}</div>}
            {error && <div className="auth-error">{error}</div>}

            <button className="sw-primary">
              <Save size={18} />
              Save changes
            </button>
          </form>
        </section>
      )}

      {activeTab === "settings" && (
        <div className="profile-tab-content">
          <Setting />
        </div>
      )}

      <footer className="profile-footer">
        <ShieldCheck size={15} />
        Your financial space. Your decisions.
      </footer>
    </main>
  );
};

export default Profile;