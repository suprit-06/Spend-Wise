import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  formatMoney,
  getCategoryOptions,
  getCustomCategories,
  getTransactions,
  saveData,
} from "../../finance";
import { confirmAction } from "./confirmAction.js";
import "./Home.css";

const PAGE_SIZE = 6;
const EDIT_WINDOW_MS = 30 * 60 * 1000;

function createEmptyForm() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return {
    title: "",
    amount: "",
    type: "expense",
    category: "Food",
    date: `${year}-${month}-${day}`,
  };
}

function getCreatedTime(transaction) {
  return Date.parse(transaction.createdAt);
}

function canEdit(transaction, now) {
  const createdTime = getCreatedTime(transaction);
  return now >= createdTime && now < createdTime + EDIT_WINDOW_MS;
}

function newestFirst(a, b) {
  const aTime = getCreatedTime(a);
  const bTime = getCreatedTime(b);

  // Older records keep their original list order.
  return (Number.isFinite(bTime) ? bTime : 0)
    - (Number.isFinite(aTime) ? aTime : 0);
}
const Transaction = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState(getTransactions);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showForm, setShowForm] = useState(() => Boolean(location.state?.openAddTransaction));
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now);
  const [customCategories, setCustomCategories] = useState(getCustomCategories);
const [categoryName, setCategoryName] = useState("");
const [categoryError, setCategoryError] = useState("");

const categoryOptions = [...new Set([
  ...getCategoryOptions(customCategories),
  ...(form.category ? [form.category] : []),
])];

const addCustomCategory = () => {
  const name = categoryName.trim().replace(/\s+/g, " ");

  if (!name || name.length > 40) {
    setCategoryError("Enter a category name between 1 and 40 characters.");
    return;
  }

  const savedCategories = getCustomCategories();
  const existing = getCategoryOptions(savedCategories).find(
    (category) => category.toLowerCase() === name.toLowerCase()
  );

  try {
    const updated = existing ? savedCategories : [...savedCategories, name];

    if (!existing) {
      saveData("transactionCategories", updated);
    }

    setCustomCategories(updated);
    setForm((current) => ({ ...current, category: existing ?? name }));
    setCategoryName("");
    setCategoryError("");
  } catch {
    setCategoryError("Couldn’t save the category. Please try again.");
  }
};

  useEffect(() => {
    const nextExpiry = transactions.reduce((earliest, transaction) => {
      const expiry = getCreatedTime(transaction) + EDIT_WINDOW_MS;
      return expiry > now ? Math.min(earliest, expiry) : earliest;
    }, Infinity);

    if (!Number.isFinite(nextExpiry)) return;

    const timeout = window.setTimeout(
      () => setNow(Date.now()),
      Math.max(0, nextExpiry - Date.now())
    );

    return () => window.clearTimeout(timeout);
  }, [transactions, now]);

  const openAddForm = () => {
    setEditingId(null);
    setForm(createEmptyForm());
    setError("");
    setShowForm(true);
  };

  const openEditForm = (transaction) => {
    const currentTime = Date.now();
    setNow(currentTime);

    if (!canEdit(transaction, currentTime)) return;

    setEditingId(transaction.id);
    setForm({
      title: transaction.title,
      amount: String(transaction.amount),
      type: transaction.type,
      category: transaction.category,
      date: transaction.date,
    });
    setError("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (location.state?.openAddTransaction) {
      navigate(location.pathname + location.search + location.hash, {
        replace: true,
        state: null,
      });
    }
    setShowForm(false);
    setEditingId(null);
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const saveTransaction = (event) => {
    event.preventDefault();

    const title = form.title.trim();
    const amount = Number(form.amount);

    if (!title || !Number.isFinite(amount) || amount <= 0) {
      setError("Enter a transaction name and an amount greater than zero.");
      return;
    }

    const currentTime = Date.now();
    const currentTransactions = getTransactions();
    const values = { ...form, title, amount };
    let updated;

    if (editingId === null) {
      updated = [
        {
          ...values,
          id: crypto.randomUUID(),
          createdAt: new Date(currentTime).toISOString(),
        },
        ...currentTransactions,
      ];
    } else {
      const original = currentTransactions.find(
        (transaction) => transaction.id === editingId
      );

      if (!original || !canEdit(original, currentTime)) {
        setNow(currentTime);
        setTransactions(currentTransactions);
        setError(
          original
            ? "The 30-minute edit window has ended."
            : "This transaction no longer exists."
        );
        return;
      }

      updated = currentTransactions.map((transaction) =>
        transaction.id === editingId
          ? { ...transaction, ...values }
          : transaction
      );
    }

    try {
      saveData("transactions", updated);
      setTransactions(updated);
      setNow(currentTime);
      closeForm();
    } catch {
      setError("Couldn’t save the transaction. Please try again.");
    }
  };

  const deleteTransaction = async (id) => {
    const confirmed = await confirmAction({
      title: "Delete transaction?",
      message: "This transaction will be removed from your records.",
      confirmLabel: "Delete transaction",
      danger: true,
    });

    if (!confirmed) return;

    const updated = getTransactions().filter((item) => item.id !== id);

    try {
      saveData("transactions", updated);
      setTransactions(updated);
      setError("");
    } catch {
      setError("Couldn’t delete the transaction. Please try again.");
    }
  };

  const query = search.trim().toLowerCase();

  const filtered = transactions
    .filter((item) => {
      const matchesSearch = `${item.title} ${item.category}`
        .toLowerCase()
        .includes(query);
      const matchesType = filter === "all" || item.type === filter;

      return matchesSearch && matchesType;
    })
    .sort(newestFirst);

  const visibleTransactions = filtered.slice(0, visibleCount);
  const editingTransaction = transactions.find(
    (transaction) => transaction.id === editingId
  );
  const editExpired =
    editingId !== null &&
    (!editingTransaction || !canEdit(editingTransaction, now));

  return (
    <main className="sw-page">
      <header className="sw-header">
        <div>
          <span className="eyebrow">EVERY PENNY MATTERS</span>
          <h1>Transactions<span>.</span></h1>
          <p>Understand where your money comes and goes.</p>
        </div>

        <button type="button" className="sw-primary" onClick={openAddForm}>
          <Plus size={18} aria-hidden="true" /> Add transaction
        </button>
      </header>

      <section className="sw-card">
        <div className="sw-toolbar">
          <div className="sw-search">
            <Search size={18} aria-hidden="true" />
            <input
              aria-label="Search transactions"
              placeholder="Search transactions..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
            />
          </div>

          <select
            aria-label="Filter by transaction type"
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
          >
            <option value="all">All transactions</option>
            <option value="income">Income</option>
            <option value="expense">Expenses</option>
          </select>
        </div>

        {!showForm && error && (
          <p className="auth-error" role="alert">{error}</p>
        )}

        {filtered.length === 0 ? (
          <div className="sw-empty">
            <h3>{transactions.length ? "No matching transactions" : "Nothing to show yet."}</h3>
            <p>
              {transactions.length
                ? "Try a different search or filter."
                : "Your transactions will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="sw-table-wrapper">
              <table className="sw-table">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleTransactions.map((item) => {
                    const editable = canEdit(item, now);
                    const hasTimestamp = Number.isFinite(getCreatedTime(item));
                    const editLabel = editable
                      ? "Edit transaction"
                      : hasTimestamp
                        ? "The 30-minute edit window has ended"
                        : "Editing is unavailable for this older transaction";

                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="sw-transaction-name">
                            <div className="sw-icon">
                              {item.type === "income" ? (
                                <ArrowDownLeft size={18} aria-hidden="true" />
                              ) : (
                                <ArrowUpRight size={18} aria-hidden="true" />
                              )}
                            </div>
                            {item.title}
                          </div>
                        </td>

                        <td>{item.category}</td>
                        <td>{item.date}</td>

                        <td className={`sw-${item.type}`}>
                          {item.type === "income" ? "+" : "-"}
                          {formatMoney(item.amount)}
                        </td>

                        <td>
                          <button
                            type="button"
                            className="sw-icon-button"
                            onClick={() => openEditForm(item)}
                            disabled={!editable}
                            style={editable ? undefined : { opacity: 0.45, cursor: "not-allowed" }}
                            title={editLabel}
                            aria-label={`${editLabel}: ${item.title}`}
                          >
                            <Pencil size={17} aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            className="sw-icon-button"
                            onClick={() => deleteTransaction(item.id)}
                            title="Delete transaction"
                            aria-label={`Delete transaction: ${item.title}`}
                          >
                            <Trash2 size={17} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div
              className="sw-between"
              style={{ marginTop: 16, flexWrap: "wrap", gap: 12 }}
            >
              <small aria-live="polite">
                Showing {visibleTransactions.length} of {filtered.length} transactions
              </small>

              {visibleCount < filtered.length && (
                <button
                  type="button"
                  className="sw-secondary"
                  onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                >
                  Show more <ChevronDown size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {showForm && (
        <div className="sw-overlay">
          <div
            className="sw-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="transaction-form-title"
            onKeyDown={(event) => {
              if (event.key === "Escape") closeForm();
            }}
          >
            <div className="sw-toolbar">
              <h2 id="transaction-form-title">
                {editingId === null ? "Add transaction" : "Edit transaction"}
              </h2>

              <button
                type="button"
                className="sw-icon-button"
                onClick={closeForm}
                aria-label="Close transaction form"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <form className="sw-form" onSubmit={saveTransaction}>
              <label htmlFor="transaction-title">Transaction name</label>
              <input
                id="transaction-title"
                name="title"
                placeholder="e.g. Monthly salary"
                value={form.title}
                onChange={handleChange}
                autoFocus
                required
              />

              <label htmlFor="transaction-amount">Amount</label>
              <input
                id="transaction-amount"
                type="number"
                name="amount"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={handleChange}
                required
              />

              <label htmlFor="transaction-type">Transaction type</label>
              <select
                id="transaction-type"
                name="type"
                value={form.type}
                onChange={handleChange}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>

              <label htmlFor="transaction-category">Category</label>
              <select
                id="transaction-category"
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <label htmlFor="custom-transaction-category">Custom category</label>
              <div className="sw-inline-form">
                <input
                  id="custom-transaction-category"
                  type="text"
                  placeholder="e.g. Rent"
                  maxLength={40}
                  value={categoryName}
                  onChange={(event) => {
                    setCategoryName(event.target.value);
                    setCategoryError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      addCustomCategory();
                    }
                  }}
                />

                <button
                  type="button"
                  className="sw-secondary"
                  onClick={addCustomCategory}
                >
                  Add category
                </button>
              </div>

              {categoryError && (
                <p className="auth-error" role="alert">{categoryError}</p>
              )}

              <label htmlFor="transaction-date">Date</label>
              <input
                id="transaction-date"
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
              />

              {(error || editExpired) && (
                <p className="auth-error" role="alert">
                  {error ||
                    (editingTransaction
                      ? "The 30-minute edit window has ended."
                      : "This transaction no longer exists.")}
                </p>
              )}

              <button
                className="sw-primary"
                type="submit"
                disabled={editExpired}
              >
                {editingId === null ? "Save transaction" : "Save changes"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};

export default Transaction;