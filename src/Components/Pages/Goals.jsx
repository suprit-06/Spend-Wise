import React, { useState } from "react";
import { Target, Plus, Trash2, CheckCircle } from "lucide-react";
import { getData, saveData, formatMoney } from "../../finance";
import { confirmAction } from "./confirmAction.js";
import "./Home.css";

const Goals = () => {
  const [goals, setGoals] = useState(() => getData("goals"));
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [contributions, setContributions] = useState({});

  const updateGoals = (updated) => {
    setGoals(updated);
    saveData("goals", updated);
  };

  const addGoal = (e) => {
    e.preventDefault();

    if (!name.trim() || Number(target) <= 0) return;

    updateGoals([
      ...goals,
      {
        id: crypto.randomUUID(),
        name,
        target: Number(target),
        saved: 0,
      },
    ]);

    setName("");
    setTarget("");
  };

  const addSavings = (id) => {
    const amount = Number(contributions[id]);

    if (!Number.isFinite(amount) || amount <= 0) return;

    updateGoals(
      goals.map((goal) =>
        goal.id === id ? { ...goal, saved: goal.saved + amount } : goal
      )
    );

    setContributions({
      ...contributions,
      [id]: "",
    });
  };

  const deleteGoal = async (id) => {
    const confirmed = await confirmAction({
      title: "Delete savings goal?",
      message: "This savings goal and its progress will be removed.",
      confirmLabel: "Delete goal",
      danger: true,
    });

    if (!confirmed) return;

    updateGoals(goals.filter((goal) => goal.id !== id));
  };

  return (
    <main className="sw-page">
      <header className="sw-header">
        <div>
          <span className="eyebrow">BUILD YOUR TOMORROW</span>
          <h1>Goals<span>.</span></h1>
          <p>Small savings today. Bigger possibilities tomorrow.</p>
        </div>
      </header>

      <section className="sw-card">
        <h3>Create a savings goal</h3>
        <form className="sw-inline-form" onSubmit={addGoal}>
          <input
            placeholder="Goal name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <input
            type="number"
            min="1"
            aria-label="Goal target amount"
            placeholder="Target amount ₹"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            required
          />

          <button className="sw-primary">
            <Plus size={18} /> Create goal
          </button>
        </form>
      </section>

      <div className="sw-grid-3">
        {goals.map((goal) => {
          const percentage = (goal.saved / goal.target) * 100;

          return (
            <article className="sw-card" key={goal.id}>
              <div className="sw-between">
                <div className="sw-icon">
                  {percentage >= 100 ? (
                    <CheckCircle size={22} />
                  ) : (
                    <Target size={22} />
                  )}
                </div>

                <button
                  className="sw-icon-button"
                  type="button"
                  aria-label={`Delete goal: ${goal.name}`}
                  onClick={() => deleteGoal(goal.id)}
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <h3>{goal.name}</h3>
              <h2>{formatMoney(goal.saved)}</h2>
              <p>Target: {formatMoney(goal.target)}</p>

              <div className="sw-progress">
                <div style={{ width: `${Math.min(percentage, 100)}%` }} />
              </div>

              <small>
                {percentage >= 100
                  ? "Goal completed!"
                  : `${percentage.toFixed(1)}% completed`}
              </small>

              <div className="sw-inline-form">
                <input
                  type="number"
                  min="1"
                  aria-label={`Contribution amount for ${goal.name}`}
                  placeholder="Add savings ₹"
                  value={contributions[goal.id] || ""}
                  onChange={(e) =>
                    setContributions({
                      ...contributions,
                      [goal.id]: e.target.value,
                    })
                  }
                />

                <button
                  className="sw-primary"
                  type="button"
                  aria-label={`Add savings to ${goal.name}`}
                  onClick={() => addSavings(goal.id)}
                >
                  <Plus size={17} />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {goals.length === 0 && (
        <div className="sw-card sw-empty">
          <Target size={38} />
          <h3>Something worth saving for.</h3>
          <p>Create your first financial goal.</p>
        </div>
      )}
    </main>
  );
};

export default Goals;