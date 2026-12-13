import "./ConfirmDialog.css";

export function confirmAction({
  title,
  message,
  confirmLabel,
  danger = false,
}) {
  const dialog = document.createElement("dialog");
  dialog.className = "spendwise-confirm";
  dialog.setAttribute("aria-labelledby", "spendwise-confirm-title");
  dialog.setAttribute("aria-describedby", "spendwise-confirm-description");

  dialog.innerHTML = `
    <form method="dialog">
      <h2 id="spendwise-confirm-title"></h2>
      <p id="spendwise-confirm-description"></p>
      <div class="spendwise-confirm__actions">
        <button type="submit" value="cancel" autofocus>Cancel</button>
        <button type="submit" value="confirm"></button>
      </div>
    </form>
  `;

  dialog.querySelector("h2").textContent = title;
  dialog.querySelector("p").textContent = message;

  const confirmButton = dialog.querySelector('[value="confirm"]');
  confirmButton.textContent = confirmLabel;
  confirmButton.className = danger
    ? "spendwise-confirm__danger"
    : "spendwise-confirm__primary";

  const previousFocus = document.activeElement;

  return new Promise((resolve) => {
    dialog.addEventListener("close", () => {
      const confirmed = dialog.returnValue === "confirm";
      dialog.remove();

      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }

      resolve(confirmed);
    }, { once: true });

    document.body.append(dialog);
    dialog.showModal();
  });
}