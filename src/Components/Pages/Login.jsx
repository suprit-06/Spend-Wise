import React, { useState } from "react";

import {
  Link,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  LoaderCircle,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { loginUser } from "../../finance";

import "./Home.css";

const Login = () => {

  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });

    setError("");
  };

  const handleLogin = async (e) => {

    e.preventDefault();

    setLoading(true);
    setError("");

    try {

      await loginUser(form.email, form.password);

      navigate("/home", { replace: true });

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }
  };

  return (
    <main className="auth-layout">

      {/* Left branding section */}

      <section className="auth-visual">

        <div className="auth-brand">
          <img src="/favicon.svg" width="28" height="28" alt="" />
          <span>SPENDWISE</span>
        </div>

        <div className="auth-orbit orbit-one" />
        <div className="auth-orbit orbit-two" />
        <div className="auth-orbit orbit-three" />

        <div className="auth-visual-content">

          <span className="auth-eyebrow">
            A BETTER WAY TO MANAGE MONEY
          </span>

          <h1>
            Make space for
            <br />
            what matters<span>.</span>
          </h1>

          <p>
            Understand your spending, build better habits
            and move towards your financial goals.
          </p>

          <div className="auth-preview-card">

            <div className="auth-preview-header">
              <Wallet size={20} />
              <TrendingUp size={20} />
            </div>

            <small>YOUR FINANCIAL JOURNEY</small>

            <h2>Small steps. Big changes.</h2>

            <div className="auth-mini-chart">
              {[25, 45, 35, 65, 55, 85, 100].map(
                (height, index) => (
                  <div
                    key={index}
                    style={{ height: `${height}%` }}
                  />
                )
              )}
            </div>

          </div>

        </div>

        <div className="auth-visual-footer">
          <ShieldCheck size={16} />
          Your data stays in this browser.
        </div>

      </section>

      {/* Login form */}

      <section className="auth-form-section">

        <div className="auth-form-container">

          <span className="auth-eyebrow">
            WELCOME BACK
          </span>

          <h1>Good to see you<span>.</span></h1>

          <p>Sign in to your personal financial space.</p>

          {location.state?.registered && (
            <div className="auth-success">
              Account created successfully. Please sign in.
            </div>
          )}

          <form
            className="modern-auth-form"
            onSubmit={handleLogin}
          >

            <label htmlFor="login-email">
              Email address
            </label>

            <div className="auth-input">

              <Mail size={19} />

              <input
                id="login-email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />

            </div>

            <label htmlFor="login-password">
              Password
            </label>

            <div className="auth-input">

              <LockKeyhole size={19} />

              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                aria-label="Toggle password visibility"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword
                  ? <EyeOff size={18} />
                  : <Eye size={18} />
                }
              </button>

            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >

              {loading ? (
                <>
                  <LoaderCircle
                    size={19}
                    className="auth-spinner"
                  />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={19} />
                </>
              )}

            </button>

          </form>

          <div className="auth-divider">
            <span />
            <small>YOUR JOURNEY STARTS HERE</small>
            <span />
          </div>

          <div className="auth-bottom-text">

            Don't have an account?

            <Link to="/register">
              Create account
            </Link>

          </div>

          <div className="auth-copyright">
            © {new Date().getFullYear()} SpendWise
          </div>

        </div>

      </section>

    </main>
  );
};

export default Login;