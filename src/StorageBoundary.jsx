import React from "react";

// Preserve unreadable browser data and offer an unmodified export for recovery.
export default class StorageBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    const exportRaw = () => {
      const records = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith("spendwise_")) records[key] = localStorage.getItem(key);
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify(records, null, 2)], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "spendwise-raw-recovery.json"; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    return <main style={{ maxWidth: 720, margin: "3rem auto", padding: "1rem", fontFamily: "sans-serif" }} role="alert">
      <h1>SpendWise could not open your data</h1>
      <p>{this.state.error.message}</p>
      <p>Your stored data has not been cleared. Download a recovery copy before attempting repairs. It contains sensitive account and financial information; keep it private.</p>
      <button type="button" onClick={exportRaw}>Download raw recovery copy</button>{" "}
      <button type="button" onClick={() => window.location.reload()}>Retry after restoring data</button>
    </main>;
  }
}
