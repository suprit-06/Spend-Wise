import { getClerkStorageId } from "./clerkStorage.js";

const ACCOUNT_KEY = "spendwise_accounts";
const SESSION_KEY = "spendwise_session";

const isObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);

const validRecord = {
  transactions: (item) =>
    isObject(item) &&
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.category === "string" &&
    typeof item.date === "string" &&
    ["income", "expense"].includes(item.type) &&
    isNumber(item.amount),

  budgets: (item) =>
    isObject(item) &&
    typeof item.id === "string" &&
    typeof item.category === "string" &&
    isNumber(item.limit) &&
    item.limit > 0,

  goals: (item) =>
    isObject(item) &&
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    isNumber(item.target) &&
    item.target > 0 &&
    isNumber(item.saved),

  transactionCategories: (name) =>
    typeof name === "string" &&
    name.trim().length > 0 &&
    name.trim().length <= 40,
};

const readStorage = (key, fallback, kind) => {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;

  let value;

  try {
    value = JSON.parse(raw);
  } catch {
    // Keep the original stored value available for recovery.
  }

  // Normalize numeric strings from older records in memory.
  if (Array.isArray(value)) {
    const fields = {
      transactions: ["amount"],
      budgets: ["limit"],
      goals: ["target", "saved"],
    }[kind] || [];

    value = value.map((item) => {
      if (!isObject(item)) return item;

      const copy = { ...item };

      for (const field of fields) {
        if (
          typeof copy[field] === "string" &&
          copy[field].trim() !== "" &&
          Number.isFinite(Number(copy[field]))
        ) {
          copy[field] = Number(copy[field]);
        }
      }

      return copy;
    });
  }

  const valid =
    kind === "preferences"
      ? isObject(value) &&
        (value.notifications === undefined ||
          typeof value.notifications === "boolean")
      : validRecord[kind] &&
        Array.isArray(value) &&
        value.every(validRecord[kind]);

  if (!valid) {
    throw new Error(
      `Stored ${kind} data is unreadable (key: ${key}). Back it up using browser developer tools and restore a valid backup before continuing.`
    );
  }

  return value;
};

export const getAccounts = () => {
  const raw = localStorage.getItem(ACCOUNT_KEY);
  if (raw === null) return [];

  let accounts;

  try {
    accounts = JSON.parse(raw);
  } catch {
    // Keep the original account data available for recovery.
  }

  if (
    !Array.isArray(accounts) ||
    !accounts.every(
      (account) =>
        account &&
        typeof account.id === "string" &&
        typeof account.email === "string" &&
        typeof account.salt === "string" &&
        typeof account.passwordHash === "string"
    )
  ) {
    throw new Error(
      "Account storage is unreadable. Do not clear browser data; back up spendwise_accounts using browser developer tools before restoring it."
    );
  }

  return accounts;
};

export const getCurrentUser = () => {
  const id = sessionStorage.getItem(SESSION_KEY);
  const account = getAccounts().find((user) => user.id === id);

  if (!account) return null;

  const { passwordHash, salt, ...user } = account;
  return user;
};

export const isAuthenticated = () => Boolean(getCurrentUser());

const hashPassword = async (password, salt) => {
  const encoder = new TextEncoder();

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 600000,
      hash: "SHA-256",
    },
    key,
    256
  );

  return Array.from(new Uint8Array(hash))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const withAccountLock = (callback) => {
  if (!navigator.locks?.request) {
    throw new Error(
      "Account changes require a browser with Web Locks support and HTTPS."
    );
  }

  return navigator.locks.request("spendwise_accounts", callback);
};

export const registerUser = async (form) => {
  const email = form.email.trim().toLowerCase();
  const salt = crypto.randomUUID();
  const passwordHash = await hashPassword(form.password, salt);

  const user = {
    id: crypto.randomUUID(),
    name: form.name.trim(),
    email,
    phone: form.phone,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  await withAccountLock(() => {
    const accounts = getAccounts();

    if (
      accounts.some((account) => account.email.trim().toLowerCase() === email)
    ) {
      throw new Error("An account already exists with this email.");
    }

    localStorage.setItem(ACCOUNT_KEY, JSON.stringify([...accounts, user]));
  });

  return true;
};

export const loginUser = async (email, password) => {
  const account = getAccounts().find(
    (user) => user.email === email.trim().toLowerCase()
  );

  if (!account) {
    throw new Error("Invalid email or password.");
  }

  const passwordHash = await hashPassword(password, account.salt);

  if (passwordHash !== account.passwordHash) {
    throw new Error("Invalid email or password.");
  }

  sessionStorage.setItem(SESSION_KEY, account.id);
  sessionStorage.setItem("spendwise_login_time", new Date().toISOString());

  return true;
};

export const logoutUser = () => {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem("spendwise_login_time");
};

export const updateUser = async (details) =>
  withAccountLock(() => {
    const currentUser = getCurrentUser();

    if (!currentUser) {
      throw new Error("Please login again.");
    }

    const accounts = getAccounts();
    const updated = accounts.map((user) =>
      user.id === currentUser.id
        ? { ...user, name: details.name.trim(), phone: details.phone }
        : user
    );

    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(updated));
    return getCurrentUser();
  });

const backupKeys = ["transactions", "budgets", "goals", "transactionCategories", "preferences"];
const preferenceValue = (data) =>
  isObject(data) && (data.notifications === undefined || typeof data.notifications === "boolean");

function validData(key, data) {
  return key === "preferences"
    ? preferenceValue(data)
    : Boolean(validRecord[key]) && Array.isArray(data) && data.every(validRecord[key]);
}

function clerkPrefix(userId) {
  return `spendwise_clerk_${userId}_`;
}

function getStorageKey(key) {
  const clerkId = getClerkStorageId();
  if (clerkId !== undefined) {
    if (!clerkId) return null;
    const prefix = clerkPrefix(clerkId);
    const generation = localStorage.getItem(prefix + "activeBackup");
    if (generation !== null && !/^[a-f0-9-]{36}$/.test(generation)) {
      throw new Error("The local backup pointer is unreadable.");
    }
    return generation ? prefix + generation + "_" + key : prefix + key;
  }

  const user = getCurrentUser();
  return user ? `spendwise_${user.id}_${key}` : null;
}

export const getData = (key, fallback = []) => {
  const storageKey = getStorageKey(key);
  return storageKey ? readStorage(storageKey, fallback, key) : fallback;
};

export const saveData = (key, data) => {
  const storageKey = getStorageKey(key);
  if (!storageKey) throw new Error("Please login first.");
  readStorage(storageKey, key === "preferences" ? {} : [], key);
  if (!validData(key, data)) throw new Error(`Invalid ${key} data; nothing was saved.`);
  localStorage.setItem(storageKey, JSON.stringify(data));
};

export const removeData = (key) => {
  const storageKey = getStorageKey(key);
  if (!storageKey) return;
  readStorage(storageKey, key === "preferences" ? {} : [], key);
  localStorage.removeItem(storageKey);
};

export function getBackupRecords(userId) {
  if (!userId || getClerkStorageId() !== userId) throw new Error("Your account changed. Sign in again.");
  return Object.fromEntries(backupKeys.map((key) => [key, getData(key, key === "preferences" ? {} : [])]));
}

export function validateBackupRecords(records) {
  if (!isObject(records) || !backupKeys.every((key) => validData(key, records[key]))) {
    throw new Error("This backup contains unsupported or damaged records.");
  }
}

export function restoreBackupRecords(userId, records) {
  if (!userId || getClerkStorageId() !== userId) throw new Error("Your account changed. Sign in again.");
  validateBackupRecords(records);

  const prefix = clerkPrefix(userId);
  const pointer = prefix + "activeBackup";
  const keysToReplace = backupKeys.map(getStorageKey);
  const generation = crypto.randomUUID();
  const written = [];
  try {
    for (const key of backupKeys) {
      const storageKey = prefix + generation + "_" + key;
      localStorage.setItem(storageKey, JSON.stringify(records[key]));
      written.push(storageKey);
    }
    // Switch all record types together after every write has succeeded.
    localStorage.setItem(pointer, generation);
  } catch (error) {
    written.forEach((key) => localStorage.removeItem(key));
    throw error;
  }

  keysToReplace.forEach((key) => localStorage.removeItem(key));
}

export const deleteUser = async (password) => {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    throw new Error("No active account.");
  }

  const accounts = getAccounts();
  const account = accounts.find((user) => user.id === currentUser.id);
  const passwordHash = await hashPassword(password, account.salt);

  if (passwordHash !== account.passwordHash) {
    throw new Error("Incorrect password.");
  }

  await withAccountLock(() => {
    const latest = getAccounts();
    const stillPresent = latest.find((user) => user.id === currentUser.id);

    if (
      !stillPresent ||
      stillPresent.passwordHash !== account.passwordHash ||
      stillPresent.salt !== account.salt
    ) {
      throw new Error("Account changed. Please try again.");
    }

    localStorage.setItem(
      ACCOUNT_KEY,
      JSON.stringify(latest.filter((user) => user.id !== currentUser.id))
    );

    const prefix = `spendwise_${currentUser.id}_`;
    Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => localStorage.removeItem(key));
  });

  logoutUser();
};

const moneyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

export const formatMoney = (amount) =>
  moneyFormatter.format(Number(amount || 0));

export const getTransactions = () => getData("transactions");

export const getSummary = (transactions = getTransactions()) => {
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + Number(item.amount), 0);

  const expenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + Number(item.amount), 0);

  return {
    income,
    expenses,
    balance: income - expenses,
  };
};

export const categories = [
  "Food",
  "Shopping",
  "Transport",
  "Education",
  "Health",
  "Entertainment",
  "Bills",
  "Salary",
  "Freelance",
  "Other",
];

export const getCustomCategories = () => getData("transactionCategories");

export const getCategoryOptions = (customCategories = getCustomCategories()) =>
  [...new Set([...categories, ...customCategories])];
