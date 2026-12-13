import React, { useState, useEffect } from "react";
import BalanceAmount from "./BalanceAmount";

import {
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import {
  UserRound,
  Mail,
  Phone,
  Settings,
  LogOut,
  ShieldCheck,
  Wallet,
  List,
  Target,
  Save,
  LayoutGrid,
  CalendarDays,
  Clock,
} from "lucide-react";

import {
  getCurrentUser,
  updateUser,
  logoutUser,
  getTransactions,
  getSummary,
  getData,
  formatMoney,
} from "../../finance";

import Setting from "./Setting";

import "./Home.css";

const Profile = () => {

  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get("tab") || "overview";

  const [user, setUser] = useState(getCurrentUser);

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [sessionTime, setSessionTime] = useState("00:00:00");

  const transactions = getTransactions();

  const { balance } = getSummary(transactions);

  const goals = getData("goals");

  useEffect(() => {

    const loginTime = sessionStorage.getItem(
      "spendwise_login_time"
    );

    const updateTimer = () => {

      const seconds = loginTime
        ? Math.max(
            0,
            Math.floor(
              (Date.now() - new Date(loginTime).getTime()) / 1000
            )
          )
        : 0;

      const hours = String(
        Math.floor(seconds / 3600)
      ).padStart(2, "0");

      const minutes = String(
        Math.floor((seconds % 3600) / 60)
      ).padStart(2, "0");

      const remainingSeconds = String(
        seconds % 60
      ).padStart(2, "0");

      setSessionTime(
        `${hours}:${minutes}:${remainingSeconds}`
      );
    };

    updateTimer();

    const timer = setInterval(updateTimer, 1000);

    return () => clearInterval(timer);

  }, []);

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

  const handleLogout = () => {

    if (!window.confirm("Are you sure you want to sign out?")) {
      return;
    }

    logoutUser();

    navigate("/login", { replace: true });
  };

  if (!user) return null;

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  const memberSince = new Date(
    user.createdAt
  ).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const tabs = [
    {
      id: "overview",
      label: "Overview",
      icon: LayoutGrid,
    },
    {
      id: "personal",
      label: "Personal information",
      icon: UserRound,
    },
    {
      id: "settings",
      label: "Settings",
      icon: Settings,
    },
  ];

  return (
    <main className="sw-page profile-page">

      <header className="sw-header">

        <div>

          <span className="eyebrow">
            YOUR PERSONAL SPACE
          </span>

          <h1>My profile<span>.</span></h1>

          <p>
            Manage your account and make SpendWise yours.
          </p>

        </div>

        <button
          className="sw-secondary"
          onClick={handleLogout}
        >
          <LogOut size={17} />
          Sign out
        </button>

      </header>

      {/* Profile banner */}

      <section className="profile-banner">

        <div className="profile-banner-decoration" />

        <div className="profile-avatar">
          {initials}
        </div>

        <div className="profile-banner-info">

          <span className="profile-member-label">
            SPENDWISE MEMBER
          </span>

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

      {/* Profile tabs */}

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

      {/* Overview tab */}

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
                  <p>+91 {user.phone}</p>
                </div>

              </div>

            </section>

            <section className="sw-card sw-sage">

              <div className="sw-icon">
                <Clock size={22} />
              </div>

              <h3>Current session</h3>

              <h2 className="profile-session-time">
                {sessionTime}
              </h2>

              <p>
                Time spent in your current SpendWise session.
              </p>

            </section>

          </div>

        </div>

      )}

      {/* Personal information tab */}

      {activeTab === "personal" && (

        <section className="sw-card profile-tab-content">

          <h3>Personal information</h3>

          <p>Update your personal account details.</p>

          <form
            className="sw-form profile-edit-form"
            onSubmit={handleUpdate}
          >

            <label htmlFor="profile-name">Full name</label>

            <input
              id="profile-name"
              value={form.name}
              onChange={(e) =>
                setForm({
                  ...form,
                  name: e.target.value,
                })
              }
              required
            />

            <label>Email address</label>

            <input
              type="email"
              value={user.email}
              readOnly
            />

            <small>
              Email is used as your account identifier.
            </small>

            <label htmlFor="profile-phone">
              Mobile number
            </label>

            <input
              id="profile-phone"
              type="tel"
              maxLength={10}
              value={form.phone}
              onChange={(e) =>
                setForm({
                  ...form,
                  phone: e.target.value,
                })
              }
              required
            />

            {message && (
              <div className="auth-success">
                {message}
              </div>
            )}

            {error && (
              <div className="auth-error">
                {error}
              </div>
            )}

            <button className="sw-primary">
              <Save size={18} />
              Save changes
            </button>

          </form>

        </section>

      )}

      {/* Integrated settings tab */}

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
