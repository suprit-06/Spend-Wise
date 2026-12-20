import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import { ClerkProvider } from "@clerk/react";
import App from "./App.jsx";
import ClerkAccountGate from "./ClerkAccountGate";
import { setClerkStorageId } from "./clerkStorage";
import "./index.css";
import "./theme.css";
import { applyTheme, getTheme } from "./theme";

applyTheme(getTheme());

const publishableKey = window.location.hostname === "spendwise.test"
  ? undefined
  : import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();
if (publishableKey) setClerkStorageId(null);

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <BrowserRouter>
    {publishableKey ? (
      <ClerkProvider
        publishableKey={publishableKey}
        signInUrl="/login"
        signUpUrl="/register"
        signInFallbackRedirectUrl="/home"
        signUpFallbackRedirectUrl="/home"
      >
        <ClerkAccountGate><App /></ClerkAccountGate>
      </ClerkProvider>
    ) : <App />}
  </BrowserRouter>
);