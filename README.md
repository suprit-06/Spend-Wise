# SpendWise

SpendWise is a personal finance dashboard for tracking income, expenses, monthly budgets, and savings goals in Indian rupees. The web app is live, and the Android app is in testing.

**[Open the live SpendWise website](https://spend-wise-tau-liart.vercel.app/)**

> [!NOTE]
> **SpendWise for Android · Coming soon**
>
> The Android app is in testing. The public APK will be available from the SpendWise website.

[Run locally](#run-locally) · [Build the Android test APK](#android-test-apk)

## Features

| Feature | What you can do |
| --- | --- |
| Dashboard and analytics | See income, spending by category, recent activity, and a six-month spending summary. |
| Transactions | Search and filter by type, browse six entries at a time by transaction date, and edit new entries for up to 30 minutes. |
| Budgets and goals | Set monthly limits for built-in or custom categories and record contributions toward savings goals. |
| Privacy and appearance | Reveal your balance when needed. Choose light or dark mode. Dark-mode expense amounts stay readable on hovered rows. |
| Profile and assistant | Manage your profile and settings, back up records to Google Drive, and ask the assistant for read-only summaries. |

## Screenshots

Screenshots show the current interface with synthetic sample data.

| Dashboard | Transactions |
| --- | --- |
| ![SpendWise dashboard](docs/screenshots/dashboard-dark.png) | ![SpendWise transaction history](docs/screenshots/transactions-dark.png) |

| Monthly budgets | Savings goals |
| --- | --- |
| ![Monthly budget for a sample category](docs/screenshots/budget-dark.png) | ![Sample emergency savings goal](docs/screenshots/goals-dark.png) |

<details>
<summary>View the sign-in screen</summary>

![SpendWise sign-in screen](docs/screenshots/login-dark.png)

</details>

## Run locally

Use Node.js 20.19+ or 22.12+ and npm, with a modern browser that supports Web Locks in a secure context.

```bash
npm ci
npm run dev
```

Open the URL Vite prints, register a local account, and sign in. Use sample data while testing.

| Command | Purpose |
| --- | --- |
| `npm test` | Run unit and storage regression tests. |
| `npm run lint` | Check source code with ESLint. |
| `npm run build` | Build the web app into `dist/`. |
| `npm run test:browser` | Run Playwright checks against the built app. Build first and set `CHROME_PATH` if Chrome uses a different path. |

## Clerk sign-in on the website

Create a Clerk application, enable the sign-in methods you want, then copy `.env.example` to `.env.local` and set `VITE_CLERK_PUBLISHABLE_KEY` to the Clerk publishable key. Use a development key with the local website. Restart Vite after changing the variable. For a deployed preview, define the matching publishable key in the hosting environment before building.

Clerk handles sign-up, sign-in, sessions, and profile management. Financial records still live in this browser and use a separate storage namespace for each Clerk user ID. Existing local accounts and records stay in their original storage namespace. A Clerk sign-in creates its own empty financial workspace. Use a build without the Clerk key to access legacy records. The web-only integration leaves the Android test app on local sign-in.

Before enabling Clerk on the live website, test sign-up, reload, sign-out, and switching between two test accounts on a preview. Use synthetic financial records. Plan a verified legacy import before moving existing users.

## Backup and restore

In **Profile → Settings → Backup and restore**, enter a separate backup passphrase and choose **Export backup file** to download an encrypted JSON file. On another device, sign in with the same Clerk account, enter the same passphrase, and use **Import backup file**. Review the preview before confirming that local records should be replaced. Manual files work without a Google Cloud client ID.

### Optional Google Drive backup

Keep the Google Cloud project on the Drive API Standard Tier. The app makes Drive requests only when a user chooses a Drive action. If Google reports a quota limit, use a manual backup file or retry later. Google Cloud controls the project tier.

Create a Google OAuth web client, enable the Google Drive API, and authorize the website and local development origins in Google Cloud. Set `VITE_GOOGLE_DRIVE_CLIENT_ID` to the client ID. Add your Google account as a test user if the consent screen is in testing. Restart Vite or rebuild after setting it.

Go to **Profile → Settings → Backup and restore** while signed in with Clerk. Use **Back up to Google Drive** to encrypt this device’s records and upload them to the app folder in Google Drive. On a different device, sign in with the same Clerk account, choose the same Google account, and enter the same backup passphrase. **Restore from Google Drive** previews the latest backup and asks before replacing records on that device.

The app uses Google Drive’s app-data scope, keeps the Drive access token in memory for the operation, and stores the passphrase only while the form is open. It uploads encrypted transactions, budgets, goals, custom categories and preferences. This is manual backup and restore. If you lose the backup passphrase, SpendWise cannot decrypt the backup.

## Android test APK

The Android prototype runs the same React build inside a WebView and installs as **SpendWise Test** on Android 7.0 or newer. It uses the separate application ID `com.suprit.spendwise.test` and its own on-device storage. The prototype has been installed and opened on one physical phone. Frame rate across devices and the release bug reported during testing are still unverified.

Build on Windows with PowerShell 7.3+, JDK 21, and the Android SDK. The commands below use Android platform 36.1 and build-tools 36.1.0.

```powershell
npm ci
./android-test/build.ps1 -JavaHome "C:/path/to/jdk-21" -AndroidSdk "C:/path/to/Android/Sdk"
```

The signed test package appears at `dist/android-test/SpendWise-Android-Test.apk`. Open it on your phone with the Files app and follow Android's installation prompts. Register a test account, add a transaction, and reopen the app to check that it persisted. Keep the test signing key in `.android-test-local/` private if you plan to install subsequent test APKs over this one.

Public distribution from the website is planned. It will use a separately signed release APK and Android's standard update prompt.

## Deployment

The web app uses React, React Router, Vite, and Lucide React. It can be deployed with Vercel using `npm ci`, `npm run build`, and `dist` as the output directory. The repository includes a route fallback in `vercel.json`. Serve the app over HTTPS so Web Crypto and Web Locks are available.

## Data and known limitations

- Accounts and financial records live in local storage. Sessions use session storage. Each browser profile and the Android prototype have their own records.
- Keep raw recovery files private because they can contain sensitive financial and account information.
- A browser test previously reproduced account loss during concurrent registration in two tabs. Use synthetic data while evaluating the app. See [verification status](VERIFICATION-STATUS.md) for coverage and open issues.
- The assistant provides deterministic summaries and general budgeting guidance.
