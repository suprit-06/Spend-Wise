import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { formatMoney } from "../../finance";
import "./BalanceAmount.css";

export default function BalanceAmount({ amount }) {
  const [visible, setVisible] = useState(false);
  const label = visible ? "Hide balance" : "Show balance";

  return (
    <div className="balance-amount">
      <h2 aria-live="polite">
        {visible ? (
          formatMoney(amount)
        ) : (
          <span aria-label="Balance hidden">••••••</span>
        )}
      </h2>

      <button
        type="button"
        className="balance-amount__toggle"
        onClick={() => setVisible((current) => !current)}
        aria-label={label}
        title={label}
      >
        {visible ? (
          <EyeOff size={20} aria-hidden="true" />
        ) : (
          <Eye size={20} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}