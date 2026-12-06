import React, { useState, useEffect, useRef } from "react";
import { Sparkles, Send, Bot, UserRound } from "lucide-react";

import {
  getSummary,
  getTransactions,
  formatMoney,
} from "../../finance";

import "./Home.css";

const Assistant = () => {
  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I'm your SpendWise assistant. Ask me about your balance, expenses, income or savings.",
    },
  ]);

  const chatEnd = useRef(null);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const generateResponse = (question) => {
    const text = question.toLowerCase();

    const { income, expenses, balance } = getSummary();

    if (text.includes("balance")) {
      return `Your recorded balance is ${formatMoney(balance)}.`;
    }

    if (text.includes("income") || text.includes("salary")) {
      return `Your total recorded income is ${formatMoney(income)}.`;
    }

    if (text.includes("category") || text.includes("highest")) {
      const spending = {};

      getTransactions()
        .filter((item) => item.type === "expense")
        .forEach((item) => {
          spending[item.category] =
            (spending[item.category] || 0) + Number(item.amount);
        });

      const highest = Object.entries(spending).sort(
        (a, b) => b[1] - a[1]
      )[0];

      return highest
        ? `Your highest spending category is ${highest[0]}, with ${formatMoney(highest[1])} in recorded expenses.`
        : "You haven't recorded any expenses yet.";
    }

    if (text.includes("expense") || text.includes("spend")) {
      return `Your total recorded expenses are ${formatMoney(expenses)}. Check Analytics for a detailed breakdown.`;
    }

    if (text.includes("saving") || text.includes("save")) {
      return `Your recorded income minus expenses is ${formatMoney(balance)}. Consider creating a savings goal to track your progress.`;
    }

    if (text.includes("budget")) {
      return "Start by setting realistic monthly limits for food, shopping, transport and other essential expenses.";
    }

    if (text.includes("hello") || text.includes("hi")) {
      return "Hello! How can I help you understand your finances today?";
    }

    return "I can currently help with balance, income, expenses, spending categories, budgets and savings.";
  };

  const sendMessage = (text) => {
    if (!text.trim()) return;

    setMessages((previous) => [
      ...previous,
      { role: "user", text },
      { role: "assistant", text: generateResponse(text) },
    ]);

    setMessage("");
  };

  return (
    <main className="sw-page">
      <header className="sw-header">
        <div>
          <span className="eyebrow">YOUR FINANCIAL COMPANION</span>
          <h1>Assistant<span>.</span></h1>
          <p>A little guidance for better financial clarity.</p>
        </div>

        <div className="sw-icon">
          <Sparkles size={24} />
        </div>
      </header>

      <section className="sw-card sw-chat">
        <div className="sw-chat-header">
          <div className="sw-icon">
            <Bot size={24} />
          </div>

          <div>
            <h3>SpendWise Assistant</h3>
            <small>Offline · Rule-based assistant</small>
          </div>
        </div>

        <div className="sw-chat-messages">
          {messages.map((item, index) => (
            <div
              key={index}
              className={`sw-message ${item.role}`}
            >
              <div className="sw-message-icon">
                {item.role === "assistant" ? (
                  <Bot size={18} />
                ) : (
                  <UserRound size={18} />
                )}
              </div>

              <div className="sw-message-bubble">{item.text}</div>
            </div>
          ))}

          <div ref={chatEnd} />
        </div>

        <div className="sw-suggestions">
          {[
            "What is my balance?",
            "Show my expenses",
            "Highest spending category",
            "How can I save?",
          ].map((question) => (
            <button
              key={question}
              onClick={() => sendMessage(question)}
            >
              {question}
            </button>
          ))}
        </div>

        <form
          className="sw-chat-input"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(message);
          }}
        >
          <input
            placeholder="Ask about your finances..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          <button className="sw-primary">
            <Send size={19} />
          </button>
        </form>
      </section>
    </main>
  );
};

export default Assistant;