import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  Asterisk,
  CheckCircle2,
} from "lucide-react";

import { registerUser } from "../../finance";

import "./Home.css";

const Register = () => {

  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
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

  const passwordStrength = [
    form.password.length >= 8,
    /[A-Z]/.test(form.password),
    /[0-9]/.test(form.password),
    /[^A-Za-z0-9]/.test(form.password),
  ].filter(Boolean).length;

  const strengthLabels = [
    "Enter a password",
    "Weak",
    "Fair",
    "Good",
    "Strong",
  ];

  const handleRegister = async (e) => {

    e.preventDefault();

    if (form.name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");

    try {

      await registerUser(form);

      navigate("/login", {
        replace: true,
        state: { registered: true },
      });

    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }
  };

  return (
    <main className="auth-layout">

      {/* Branding section */}

      <section className="auth-visual">

        <div className="auth-brand">
          <img src="/favicon.svg" width="28" height="28" alt="" />
          <span>SPENDWISE</span>
        </div>

        <div className="auth-orbit orbit-one" />
        <div className="auth-orbit orbit-two" />
        <div className="auth-orbit orbit-three" />

        <div className="auth-visual-content">

          <Asterisk
            size={100}
            strokeWidth={0.7}
            className="register-decoration"
          />

          <span className="auth-eyebrow">
            YOUR FUTURE STARTS TODAY
          </span>

          <h1>
            Create a little
            <br />
            more clarity<span>.</span>
          </h1>

          <p>
            Take control of your finances, one thoughtful
            decision at a time.
          </p>

          <div className="auth-benefits">

            {[
              "Track income and expenses",
              "Create meaningful savings goals",
              "Understand your spending habits",
              "Manage your personal financial space",
            ].map((item) => (

              <div key={item}>
                <CheckCircle2 size={18} />
                <span>{item}</span>
              </div>

            ))}

          </div>

        </div>

        <div className="auth-visual-footer">
          <ShieldCheck size={17} />
          Small steps. Clearer picture.
        </div>

      </section>

      {/* Registration form */}

      <section className="auth-form-section">

        <div className="auth-form-container register-container">

          <span className="auth-eyebrow">
            BEGIN YOUR JOURNEY
          </span>

          <h1>Create your space<span>.</span></h1>

          <p>Start building better financial habits.</p>

          <form
            className="modern-auth-form"
            onSubmit={handleRegister}
          >

            <label htmlFor="register-name">
              Full name
            </label>

            <div className="auth-input">

              <UserRound size={18} />

              <input
                id="register-name"
                name="name"
                placeholder="Enter your full name"
                value={form.name}
                onChange={handleChange}
                autoComplete="name"
                required
              />

            </div>

            <label htmlFor="register-email">
              Email address
            </label>

            <div className="auth-input">

              <Mail size={18} />

              <input
                id="register-email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />

            </div>

            <label htmlFor="register-phone">
              Mobile number
            </label>

            <div className="auth-input">

              <Phone size={18} />

              <span className="auth-country-code">+91</span>

              <input
                id="register-phone"
                type="tel"
                name="phone"
                placeholder="Enter mobile number"
                maxLength={10}
                value={form.phone}
                onChange={handleChange}
                autoComplete="tel-national"
                required
              />

            </div>

            <label htmlFor="register-password">
              Password
            </label>

            <div className="auth-input">

              <LockKeyhole size={18} />

              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={handleChange}
                autoComplete="new-password"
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

            {/* Password strength */}

            <div className="password-strength">

              <div className="strength-bars">

                {[1, 2, 3, 4].map((level) => (

                  <div
                    key={level}
                    className={
                      level <= passwordStrength
                        ? `strength-active strength-${passwordStrength}`
                        : ""
                    }
                  />

                ))}

              </div>

              <small>
                {strengthLabels[passwordStrength]}
              </small>

            </div>

            <label htmlFor="confirm-password">
              Confirm password
            </label>

            <div className="auth-input">

              <ShieldCheck size={18} />

              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={handleChange}
                autoComplete="new-password"
                required
              />

            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >

              {loading ? (
                <>
                  <LoaderCircle
                    size={19}
                    className="auth-spinner"
                  />
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight size={19} />
                </>
              )}

            </button>

          </form>

          <div className="auth-bottom-text">

            Already have an account?

            <Link to="/login">Sign in</Link>

          </div>

        </div>

      </section>

    </main>
  );
};

export default Register;