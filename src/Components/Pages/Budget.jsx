import React, { useState } from "react";
import { Wallet, Plus, Trash2 } from "lucide-react";

import {
  getData,
  saveData,
  getTransactions,
  formatMoney,
  getCategoryOptions,
} from "../../finance";

import "./Home.css";

const Budget = () => {
  const [budgets, setBudgets] = useState(() => getData("budgets"));
  const [category, setCategory] = useState("Food");
  const [limit, setLimit] = useState("");

  const categoryOptions = getCategoryOptions();
  const transactions = getTransactions();
  const currentMonth = new Date().toLocaleDateString("en-CA").slice(0, 7);

  const addBudget = (e) => {
    e.preventDefault();

    if (Number(limit) <= 0) return;

    const updated = [
      ...budgets.filter((item) => item.category !== category),
      {
        id: crypto.randomUUID(),
        category,
        limit: Number(limit),
      },
    ];

    saveData("budgets", updated);
    setBudgets(updated);
    setLimit("");
  };

  const deleteBudget = (id) => {
    const updated = budgets.filter((item) => item.id !== id);
    saveData("budgets", updated);
    setBudgets(updated);
  };

  return (
    <main className="sw-page">
      <header className="sw-header">
        <div>
          <span className="eyebrow">SPEND WITH INTENTION</span>
          <h1>Budget<span>.</span></h1>
          <p>Give every rupee a purpose.</p>
        </div>
      </header>

      <section className="sw-card">
        <h3>Create monthly budget</h3>

        <form className="sw-inline-form" onSubmit={addBudget}>
          <select
            aria-label="Budget category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categoryOptions.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <input
            type="number"
            aria-label="Budget limit"
            placeholder="Monthly limit ₹"
            min="1"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            required
          />

          <button className="sw-primary">
            <Plus size={18} /> Set budget
          </button>
        </form>
      </section>

      <div className="sw-grid-3">
        {budgets.map((budget) => {
          const spent = transactions
            .filter(
              (item) =>
                item.type === "expense" &&
                item.category === budget.category &&
                item.date.startsWith(currentMonth)
            )
            .reduce((sum, item) => sum + Number(item.amount), 0);

          const percentage = (spent / budget.limit) * 100;

          return (
            <article className="sw-card" key={budget.id}>
              <div className="sw-between">
                <div className="sw-icon">
                  <Wallet size={20} />
                </div>

                <button
                  className="sw-icon-button"
                  onClick={() => deleteBudget(budget.id)}
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <h3>{budget.category}</h3>
              <h2>{formatMoney(spent)}</h2>
              <p>of {formatMoney(budget.limit)} monthly limit</p>

              <div className="sw-progress">
                <div
                  style={{
                    width: `${Math.min(percentage, 100)}%`,
                    background: percentage >= 100 ? "#b87970" : "",
                  }}
                />
              </div>

              <div className="sw-between">
                <small>{percentage.toFixed(0)}% used</small>

                <small>
                  {percentage >= 100
                    ? "Limit reached"
                    : `${formatMoney(budget.limit - spent)} left`}
                </small>
              </div>
            </article>
          );
        })}
      </div>

      {budgets.length === 0 && (
        <div className="sw-card sw-empty">
          <Wallet size={35} />
          <h3>Start with a plan.</h3>
          <p>Create your first monthly budget.</p>
        </div>
      )}
    </main>
  );
};

export default Budget;