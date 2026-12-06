import React from "react";
import {
  Plus,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  List,
  ChartNoAxesCombined,
  LayoutGrid,
  Diamond,
  Asterisk,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  getTransactions,
  getSummary,
  formatMoney,
} from "../../finance";

import "./Home.css";

const Home = () => {
  const navigate = useNavigate();

  const transactions = getTransactions();

  const { income, expenses, balance } = getSummary(transactions);
  const months = Array.from({ length: 6 }, (_, index) => {

    const today = new Date();

    const date = new Date(
      today.getFullYear(),
      today.getMonth() - (5 - index),
      1
    );

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1)
      .padStart(2, "0");

    const monthKey = `${year}-${month}`;

    const label = date.toLocaleDateString("en-IN", {
      month: "short",
    });

    const amount = transactions
      .filter(
        (item) =>
          item.type === "expense" &&
          item.date.startsWith(monthKey)
      )
      .reduce(
        (total, item) => total + Number(item.amount),
        0
      );

    return {
      label,
      amount,
      monthKey,
    };

  });

  const maxExpense = Math.max(
    ...months.map((month) => month.amount),
    1
  );

  const currentDate = new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const recentTransactions = [...transactions]
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 4);

  const categoryData = transactions
  .filter((item) => item.type === "expense")
  .reduce((result, item) => {

    result[item.category] =
      (result[item.category] || 0) +
      Number(item.amount);

    return result;

  }, {});

const categoryEntries = Object.entries(categoryData)
  .sort((a, b) => b[1] - a[1]);

  const totalMoney = income + expenses;

const incomePercentage =
  totalMoney > 0
    ? (income / totalMoney) * 100
    : 0;

const expensePercentage =
  totalMoney > 0
    ? (expenses / totalMoney) * 100
    : 0;

  return (
    <main className="home-page">
      <div className="dashboard">

        {/* Header */}

        <header className="dashboard-header">
          <div>
            <div className="brand-label">
              <Diamond size={13} />
              SPENDWISE PERSONAL FINANCE
            </div>

            <h1>
              Financial overview<span>.</span>
            </h1>

            <p>Make space for what matters.</p>
          </div>

          <div className="header-actions">
            <span className="date-badge">{currentDate}</span>

            <button
              className="add-transaction"
              onClick={() => navigate("/transactions")}
            >
              <Plus size={17} />
              Add transaction
            </button>
          </div>
        </header>

        {/* Dashboard Grid */}

        <section className="dashboard-grid">

          {/* Spending Activity */}

          <article className="dashboard-card spending-card">
            <div className="card-header">
              <div>
                <span className="eyebrow">THE BIG PICTURE</span>
                <h3>Spending activity</h3>
              </div>

              <span className="period-badge">
                Last 6 months
              </span>
            </div>

            <div className="expense-summary">
              <span>Total expenses</span>
              <h2>{formatMoney(expenses)}</h2>
              <span>All time</span>
            </div>

            <div className="spending-chart">

              {months.map((month) => (

                <div
                  className="chart-column"
                  key={month.monthKey}
                >

                  <div className="chart-bar-container">

                    <div
                      className="chart-bar-fill"
                      style={{
                        height: `${(month.amount / maxExpense) * 100}%`,
                      }}
                      title={`${month.label}: ${formatMoney(month.amount)}`}
                    />

                  </div>

                  <span>{month.label}</span>

                </div>

              ))}

            </div>

            <div className="chart-footer">
              <span>
                <i className="chart-dot"></i>
                Expenses
              </span>

              <span>Based on your transactions</span>
            </div>
          </article>

          {/* Balance Card */}

          <article className="dashboard-card balance-card">
            <div className="card-header">
              <span className="eyebrow">YOUR BALANCE</span>

              <div className="balance-icon">
                <Wallet size={18} />
              </div>
            </div>

            <div className="balance-content">
              <h3>Room to breathe.</h3>

              <h2>{formatMoney(balance)}</h2>

              <p>Everything in, minus everything out.</p>
            </div>

            <div className="balance-footer">
              <span>AVAILABLE BALANCE</span>
              <ArrowUpRight size={17} />
            </div>
          </article>

          {/* Recent Activity */}

          <article className="dashboard-card recent-card">

            <div className="card-header">
              <div>
                <span className="eyebrow">THE LATEST</span>
                <h3>Recent activity</h3>
              </div>

              <button
                className="circle-button"
                onClick={() => navigate("/transactions")}
              >
                <ArrowUpRight size={17} />
              </button>
            </div>

            {recentTransactions.length === 0 ? (

              <div className="empty-activity">

                <div className="empty-icon">
                  <List size={22} />
                </div>

                <h4>A fresh start</h4>

                <p>
                  Your recent transactions will appear here.
                </p>

                <button
                  className="text-button"
                  onClick={() => navigate("/transactions")}
                >
                  Add your first transaction
                  <ArrowUpRight size={14} />
                </button>

              </div>

            ) : (

              <div className="recent-list">

                {recentTransactions.map((item) => (

                  <div className="recent-item" key={item.id}>

                    <div className={`recent-icon ${item.type}`}>
                      {item.type === "income" ? (
                        <ArrowDownLeft size={18} />
                      ) : (
                        <ArrowUpRight size={18} />
                      )}
                    </div>

                    <div className="recent-info">
                      <h4>{item.title}</h4>
                      <p>{item.category} · {item.date}</p>
                    </div>

                    <strong className={`recent-amount ${item.type}`}>
                      {item.type === "income" ? "+" : "-"}
                      {formatMoney(item.amount)}
                    </strong>

                  </div>

                ))}

              </div>

            )}

          </article>

          {/* Income */}

          <article className="dashboard-card income-card">
            <div className="card-header">
              <span className="eyebrow">MONEY IN</span>

              <div className="circle-button">
                <ArrowDownLeft size={16} />
              </div>
            </div>

            <div className="money-content">
              <span>Income</span>

              <h2>{formatMoney(income)}</h2>

              <p>All-time income</p>
            </div>

            <div className="progress-track">
              <div
                className="income-progress"
                style={{
                  width: `${incomePercentage}%`,
                }}
              />
            </div>
          </article>

          {/* Expenses */}

          <article className="dashboard-card expense-card">
            <div className="card-header">
              <span className="eyebrow">MONEY OUT</span>

              <div className="circle-button">
                <ArrowUpRight size={16} />
              </div>
            </div>

            <div className="money-content">
              <span>Expenses</span>

              <h2>{formatMoney(expenses)}</h2>

              <p>All-time spending</p>
            </div>

            <div className="progress-track">
              <div
                className="expense-progress"
                style={{
                  width: `${expensePercentage}%`,
                }}
              />
            </div>
          </article>

          {/* Spending Categories */}

          <article className="dashboard-card category-card">

            <div className="card-header">

              <div>
                <span className="eyebrow">WHERE IT GOES</span>
                <h3>By category</h3>
              </div>

              <button
                className="circle-button"
                onClick={() => navigate("/analytics")}
              >
                <ChartNoAxesCombined size={17} />
              </button>

            </div>

            {categoryEntries.length === 0 ? (

              <p>
                Your spending categories will appear as
                you add expenses.
              </p>

            ) : (

              <div className="home-categories">

                {categoryEntries.slice(0, 4).map(([category, amount]) => (

                  <div className="home-category-item" key={category}>

                    <div className="category-details">
                      <span>{category}</span>
                      <strong>{formatMoney(amount)}</strong>
                    </div>

                    <div className="category-track">
                      <div
                        className="category-fill"
                        style={{
                          width: `${(amount / expenses) * 100}%`,
                        }}
                      />
                    </div>

                  </div>

                ))}

              </div>

            )}

          </article>

          {/* Motivation Card */}

          <article className="dashboard-card clarity-card">
            <div className="clarity-content">
              <span className="eyebrow">
                A MOMENT OF CLARITY
              </span>

              <h3>
                Small steps.
                <br />
                <span>Clearer picture.</span>
              </h3>

              <p>
                Every entry brings you closer
                <br />
                to understanding your money.
              </p>
            </div>

            <Asterisk
              className="clarity-icon"
              size={90}
              strokeWidth={0.8}
            />
          </article>

        </section>

        {/* Footer */}

        <footer className="dashboard-footer">
          <span>YOUR FINANCES, IN FOCUS</span>
          <span>Private by design · Stored on this device</span>
        </footer>

      </div>

      {/* Floating Quick Navigation */}

      <div className="quick-navigation">

        <button onClick={() => navigate("/home")}>
          <LayoutGrid size={19} />
        </button>

        <button
          title="Analytics"
          aria-label="Analytics"
          onClick={() => navigate("/analytics")}
        >
          <ChartNoAxesCombined size={19} />
        </button>

        <button
          title="Transactions"
          aria-label="Transactions"
          onClick={() => navigate("/transactions")}
        >
          <List size={19} />
        </button>

        <button
          title="Add transaction"
          aria-label="Add transaction"
          onClick={() => navigate("/transactions")}
        >
          <Plus size={20} />
        </button>

      </div>
    </main>
  );
};

export default Home;