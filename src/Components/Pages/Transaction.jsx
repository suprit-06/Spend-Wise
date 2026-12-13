import React, { useState } from "react";
import {
  Plus,
  Search,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  X,
} from "lucide-react";
import {
  getTransactions,
  saveData,
  formatMoney,
  categories,
} from "../../finance";
import { confirmAction } from "./confirmAction.js";
import "./Home.css";

const Transaction = () => {
  const [transactions, setTransactions] = useState(getTransactions);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);

  const initialForm = {
    title: "",
    amount: "",
    type: "expense",
    category: "Food",
    date: new Date().toLocaleDateString("en-CA"),
  };

  const [form, setForm] = useState(initialForm);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const addTransaction = (e) => {
    e.preventDefault();

    if (!form.title.trim() || Number(form.amount) <= 0) return;

    const updated = [
      {
        ...form,
        id: crypto.randomUUID(),
        amount: Number(form.amount),
      },
      ...transactions,
    ];

    setTransactions(updated);
    saveData("transactions", updated);
    setForm(initialForm);
    setShowForm(false);
  };

  const deleteTransaction = async (id) => {
    const confirmed = await confirmAction({
      title: "Delete transaction?",
      message: "This transaction will be removed from your records.",
      confirmLabel: "Delete transaction",
      danger: true,
    });

    if (!confirmed) return;

    const updated = transactions.filter((item) => item.id !== id);
    setTransactions(updated);
    saveData("transactions", updated);
  };

  const filtered = transactions.filter((item) => {
    const matchesSearch = `${item.title} ${item.category}`
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesType = filter === "all" || item.type === filter;

    return matchesSearch && matchesType;
  });

  return (
    <main className="sw-page">
      <header className="sw-header">
        <div>
          <span className="eyebrow">EVERY PENNY MATTERS</span>
          <h1>Transactions<span>.</span></h1>
          <p>Understand where your money comes and goes.</p>
        </div>

        <button className="sw-primary" onClick={() => setShowForm(true)}>
          <Plus size={18} /> Add transaction
        </button>
      </header>

      <section className="sw-card">
        <div className="sw-toolbar">
          <div className="sw-search">
            <Search size={18} />
            <input
              placeholder="Search transactions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All transactions</option>
            <option value="income">Income</option>
            <option value="expense">Expenses</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="sw-empty">
            <h3>Nothing to show yet.</h3>
            <p>Your transactions will appear here.</p>
          </div>
        ) : (
          <div className="sw-table-wrapper">
            <table className="sw-table">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="sw-transaction-name">
                        <div className="sw-icon">
                          {item.type === "income" ? (
                            <ArrowDownLeft size={18} />
                          ) : (
                            <ArrowUpRight size={18} />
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
                        className="sw-icon-button"
                        onClick={() => deleteTransaction(item.id)}
                        aria-label="Delete transaction"
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showForm && (
        <div className="sw-overlay">
          <div className="sw-modal">
            <div className="sw-toolbar">
              <h2>Add transaction</h2>
              <button
                className="sw-icon-button"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form className="sw-form" onSubmit={addTransaction}>
              <label>Transaction name</label>
              <input
                name="title"
                placeholder="e.g. Monthly salary"
                value={form.title}
                onChange={handleChange}
                required
              />

              <label>Amount</label>
              <input
                type="number"
                name="amount"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={handleChange}
                required
              />

              <label>Transaction type</label>
              <select name="type" value={form.type} onChange={handleChange}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>

              <label>Category</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
              >
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>

              <label>Date</label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
              />

              <button className="sw-primary" type="submit">
                Save transaction
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};

export default Transaction;