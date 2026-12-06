# SpendWise

SpendWise is a browser-local personal finance application. It supports password-based local accounts, transactions, budgets, goals, an assistant that reads and summarizes data, and backup export from Profile settings. Amounts are displayed in INR; no currency conversion is performed. Goal contributions are tracked separately from transactions.

## Run and verify

Use Node.js 20.19+ or 22.12+ and npm:

```sh
npm ci
npm run dev
npm test
npm run lint
npm run test:browser
npm run build
npm run preview
```

The production output is `dist`. Deploy as a Vite site on HTTPS, with `npm ci` as the install command and `npm run build` as the build command. `vercel.json` provides the client-side route fallback for Vercel. No environment variables or external services are required. Other static hosts must serve `index.html` for client-side routes.

## Storage, recovery and security

Accounts and financial data remain in this browser's local storage; the current session is in session storage. Data does not automatically sync across devices. Clearing browser data can remove it. Export a backup from Profile settings regularly and keep it private. The normal export is a JSON copy, not an automatic restore facility.

If stored data is unreadable, the recovery screen offers a raw export without clearing or changing the stored values. That export includes account password hashes and financial data: store it securely. Restore a known-good value for the indicated localStorage key using browser developer tools, then retry. Browser storage errors raised during an action may also appear in the browser console; do not clear data without making a copy first.

Account modifications use Web Locks, available only in supporting browsers and secure contexts (HTTPS or localhost); they fail closed if unavailable. Passwords are hashed locally, but browser-local accounts and client-side route guards are not secure server-side access control. Anyone with access to the browser profile can inspect or alter the data. Private multi-user deployment requires server-side authentication, authorization, and secure data storage. Never use real financial data on a shared browser profile.

## Verification limits

The automated tests cover simulated concurrent registrations, selected corrupt storage cases, numeric-string legacy values, and basic totals. They do not replace real cross-tab tests, full browser smoke tests, accessibility checks, or performance benchmarks. Chrome is required for browser tests; set CHROME_PATH to its executable if installed elsewhere. A repeated real cross-tab registration test has failed intermittently, so this source is not ready for deployment.

