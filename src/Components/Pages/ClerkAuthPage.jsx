import { ClerkFailed, ClerkLoading, SignIn, SignUp } from "@clerk/react";
import { ArrowDownLeft, ArrowUpRight, Diamond } from "lucide-react";
import "./ClerkAuthPage.css";

const appearance = {
  options: {
    socialButtonsPlacement: "bottom",
    unsafe_disableDevelopmentModeWarnings: true,
  },
  variables: {
    colorPrimary: "var(--entry-accent)",
    colorPrimaryForeground: "var(--entry-accent-ink)",
    colorBackground: "var(--entry-panel)",
    colorForeground: "var(--entry-ink)",
    colorMutedForeground: "var(--entry-muted)",
    colorInput: "var(--entry-input)",
    colorInputForeground: "var(--entry-ink)",
    colorBorder: "var(--entry-border)",
    borderRadius: "0.875rem",
    fontFamily: "inherit",
  },
  elements: {
    rootBox: "entry-clerk-root",
    cardBox: "entry-clerk-card",
    formFieldInput: "entry-clerk-input",
    formButtonPrimary: "entry-clerk-submit",
  },
};

const barHeights = [29, 44, 36, 58, 48, 72, 63, 87];

export default function ClerkAuthPage({ register, loading = false }) {
  return (
    <main className="entry-page">
      <header className="entry-header">
        <div className="entry-brand"><img src="/favicon.svg" width="28" height="28" alt="" /> SpendWise</div>
      </header>
      <section className="entry-form" aria-label={register ? "Create a SpendWise account" : "SpendWise sign-in"}>
        {loading ? (
          <div className="entry-status">
            <ClerkLoading><p role="status">Connecting to sign-in…</p></ClerkLoading>
            <ClerkFailed><p role="alert">Sign-in could not connect. Reload to try again.</p></ClerkFailed>
          </div>
        ) : register
          ? <SignUp routing="hash" signInUrl="/login" appearance={appearance} />
          : <SignIn routing="hash" signUpUrl="/register" appearance={appearance} />}
      </section>
      <section className="entry-visual">
        <div className="entry-intro">
          <h1>{register ? "Make a plan for your money." : "See where your money goes."}</h1>
          <p>Track everyday spending, set budgets, and save for what matters.</p>
        </div>
        <div className="entry-snapshot" aria-hidden="true">
          <div className="entry-snapshot-bar"><Diamond size={14} /> Spending activity</div>
          <div className="entry-snapshot-heading">
            <div><span>Monthly overview</span><strong>₹24,800</strong></div>
            <span className="entry-sample">Sample</span>
          </div>
          <div className="entry-chart">
            {barHeights.map((height, index) => (
              <span key={height} style={{ "--bar-height": `${height}%`, "--bar-delay": `${index * 32}ms` }} />
            ))}
          </div>
          <div className="entry-movements">
            <span><ArrowDownLeft size={17} /> Income</span>
            <span><ArrowUpRight size={17} /> Spending</span>
          </div>
        </div>
      </section>

    </main>
  );
}
