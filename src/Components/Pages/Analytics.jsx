import React from "react";
import BalanceAmount from "./BalanceAmount";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ChartPie,
} from "lucide-react";

import {
  getTransactions,
  getSummary,
  formatMoney,
} from "../../finance";

import "./Home.css";

const Analytics = () => {
  const transactions = getTransactions();

  const { income, expenses, balance } = getSummary(transactions);

  const categoryData = transactions
    .filter((item) => item.type === "expense")
    .reduce((result, item) => {
      result[item.category] =
        (result[item.category] || 0) + Number(item.amount);

      return result;
    }, {});

  const maxAmount = Math.max(income, expenses, 1);

  const savingsRate =
    income > 0 ? ((balance / income) * 100).toFixed(1) : "0";

  return (
    <main className="sw-page">
      <header className="sw-header">
        <div>
          <span className="eyebrow">THE BIGGER PICTURE</span>
          <h1>Analytics<span>.</span></h1>
          <p>Turn your financial activity into meaningful insights.</p>
        </div>
      </header>

      <div className="sw-grid-3">
        <article className="sw-card">
          <TrendingUp size={23} />
          <p>Total income</p>
          <h2 className="sw-income">{formatMoney(income)}</h2>
        </article>

        <article className="sw-card">
          <TrendingDown size={23} />
          <p>Total expenses</p>
          <h2 className="sw-expense">{formatMoney(expenses)}</h2>
        </article>

        <article className="sw-card sw-dark">
          <Wallet size={23} />
          <p>Net balance</p>
          <BalanceAmount amount={balance} />
        </article>
      </div>

      <div className="sw-grid-2">
        <section className="sw-card">
          <span className="eyebrow">CASH FLOW</span>
          <h3>Income vs expenses</h3>

          <div className="sw-comparison-chart">
            <div>
              <div
                className="sw-chart-income"
                style={{ height: `${(income / maxAmount) * 180}px` }}
              />
              <span>Income</span>
            </div>

            <div>
              <div
                className="sw-chart-expense"
                style={{ height: `${(expenses / maxAmount) * 180}px` }}
              />
              <span>Expenses</span>
            </div>
          </div>
        </section>

        <section className="sw-card">
          <span className="eyebrow">SPENDING BREAKDOWN</span>
          <h3>Expenses by category</h3>

          {Object.keys(categoryData).length === 0 ? (
            <div className="sw-empty">
              <ChartPie size={35} />
              <p>Add expenses to see your spending breakdown.</p>
            </div>
          ) : (
            Object.entries(categoryData)
              .sort((a, b) => b[1] - a[1])
              .map(([category, amount]) => (
                <div className="sw-progress-group" key={category}>
                  <div className="sw-between">
                    <span>{category}</span>
                    <strong>{formatMoney(amount)}</strong>
                  </div>

                  <div className="sw-progress">
                    <div
                      style={{
                        width: `${(amount / expenses) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))
          )}
        </section>
      </div>

      <section className="sw-card sw-sage">
        <span className="eyebrow">FINANCIAL INSIGHT</span>
        <h2>{savingsRate}% savings rate</h2>
        <p>Calculated from your recorded income and expenses.</p>
      </section>
    </main>
  );
};

export default Analytics;