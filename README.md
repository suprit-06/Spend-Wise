<div align="center">

# SpendWise

**A calmer view of your money.**

Track income and expenses, plan monthly budgets, and make steady progress toward savings goals in a browser-based personal finance dashboard.

[Explore the features](#features) · [Get started](#getting-started) · [Deployment](#deployment) · [Data and security](#data-and-security)

</div>

> **Project status:** SpendWise is a browser-local application intended for demonstration and personal experimentation. Concurrent registrations in separate tabs have intermittently resulted in account loss. Do not rely on this version for financial data you cannot afford to lose. See [Verification status](VERIFICATION-STATUS.md).

## Overview

SpendWise brings everyday financial information into one place. Record transactions, see how income compares with spending, group expenses by category, set monthly limits, and track progress toward savings goals. A responsive interface keeps the dashboard usable on desktop and smaller screens.

The application runs entirely in the browser. Accounts and financial records are stored locally on the current device; there is no hosted database or cross-device synchronization.

## Screenshots

The screenshots below use **synthetic sample data**.

### Financial dashboard

Review balance, recent activity, income, expenses, and spending by category at a glance.

![SpendWise dashboard with a balance, spending summary and recent transactions](docs/screenshots/dashboard.png)

### Transactions

Browse transaction history, search across records, filter by type, and add or delete entries. The list is paginated for larger histories.

![SpendWise transaction history and filters](docs/screenshots/transactions.png)

### Budgets and goals

Set a category budget and follow progress toward a savings target.

| Monthly budget | Savings goals |
| --- | --- |
| ![Budget screen with a sample food budget](docs/screenshots/budget.png) | ![Goals screen with a sample emergency fund](docs/screenshots/goals.png) |

### Local account sign-in

![SpendWise login screen](docs/screenshots/login.png)

## Features

- **Dashboard:** view income, expenses, balance, recent transactions, and category summaries.
- **Transactions:** record income and expenses with a title, amount, category, and date; search, filter, paginate, and delete entries.
- **Analytics:** explore summaries based on recorded activity.
- **Budgets:** set monthly category limits and compare them with recorded spending.
- **Goals:** create savings targets and record contributions. Contributions are tracked separately from transactions.
- **Assistant:** ask for read-only summaries of recorded finances and basic budgeting guidance.
- **Profile and settings:** manage local profile details, preferences, exports, and account deletion.
- **Backup and recovery:** export financial data as JSON; an unreadable-storage screen offers a raw recovery copy.
- **INR display:** amounts are formatted in Indian rupees. The app does not convert currencies.

## Technology

| Area | Technology |
| --- | --- |
| User interface | React 19, React Router, CSS |
| Build tooling | Vite |
| Icons | Lucide React |
| Local data | Browser localStorage and sessionStorage |
| Verification | Node test runner, ESLint, Playwright |

## Getting started

### Requirements

- Node.js 20.19+ or 22.12+ and npm.
- A modern browser in a secure context: localhost for development or HTTPS when deployed. Account changes require Web Locks support.

### Installation

```bash
git clone https://github.com/suprit-06/Spend-Wise.git
cd Spend-Wise
npm ci
npm run dev
```

Open the local address printed by Vite. Register an account, then sign in to reach the dashboard. Use synthetic data while evaluating this version.

### Available commands

```bash
npm run dev           # Start the development server
npm test              # Run unit and storage regression tests
npm run lint          # Run ESLint
npm run build         # Build production files in dist/
npm run preview       # Preview the production build locally
npm run test:browser  # Run browser checks against the built app
```

The browser test configuration defaults to Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`; set `CHROME_PATH` to your Chrome executable if it is installed elsewhere. Run `npm run build` before browser tests. The cross-tab registration check is known to fail intermittently; see [the verification report](VERIFICATION-STATUS.md) for results and remaining coverage.

## Deployment

For a Git-connected Vercel deployment, import this repository and use the following settings:

| Setting | Value |
| --- | --- |
| Framework preset | Vite |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variables | None required |

The included `vercel.json` rewrites application routes to `index.html`. Other static hosts need an equivalent fallback. Serve the app over HTTPS so browser security features, including Web Crypto and Web Locks, are available.

## Data and security

- **Browser-local data:** accounts, transactions, budgets, goals, and preferences are stored in localStorage. The active session is kept in sessionStorage. Data is not automatically synchronized or backed up; clearing browser data can remove it.
- **Local passwords:** passwords are hashed in the browser. Client-side route protection is not server-side authentication or authorization; someone with access to the browser profile can inspect or alter the stored data.
- **Backups:** export a JSON copy from **Profile → Settings** and keep it private. The app does not offer an automatic import/restore flow.
- **Recovery:** if stored data cannot be read, the recovery screen can download raw stored values without clearing them. This file can include password hashes and financial records. Keep it private, and restore a known-good value using browser developer tools before retrying.
- **Production use:** private multi-user use would require server-side authentication, authorization, secure storage, and resolution of the known account concurrency defect.

## Project structure

```text
src/
├── Components/Pages/  # Dashboard, transactions, analytics, budgets, goals, auth and profile
├── Routing/           # Application routes and route guards
├── finance.js         # Local accounts, storage and financial helpers
└── StorageBoundary.jsx
browser-tests/         # Playwright browser checks
tests/                 # Unit and storage regression tests
docs/screenshots/      # README images using synthetic data
```

## Known limitations

- Real cross-tab registration tests have intermittently lost an account; the cause remains under investigation.
- Financial records are local to a browser and may be lost if its data is cleared.
- The assistant provides deterministic, read-only responses; it is not a financial adviser.
- Some browser smoke, accessibility, recovery, and mobile scenarios remain unverified. Check [VERIFICATION-STATUS.md](VERIFICATION-STATUS.md) before release.
