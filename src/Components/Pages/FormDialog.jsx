import { useLayoutEffect, useRef } from "react";

export default function FormDialog({ titleId, fallbackFocusRef, onCancel, children }) {
  const dialogRef = useRef(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    dialog.showModal();
    dialog.querySelector("[data-initial-focus]")?.focus();

    return () => {
      dialog.close();
      if (
        opener instanceof HTMLElement &&
        opener !== document.body &&
        opener.isConnected &&
        !opener.matches(":disabled")
      ) {
        opener.focus();
      } else {
        fallbackFocusRef?.current?.focus();
      }
    };
  }, [fallbackFocusRef]);

  function keepTabInside(event) {
    if (event.key !== "Tab") return;

    const stops = [...event.currentTarget.querySelectorAll(
      "button, input, select, textarea, a[href], [tabindex]"
    )].filter((control) =>
      control.tabIndex >= 0 && !control.matches(":disabled") && control.getClientRects().length
    );
    const first = stops[0];
    const last = stops.at(-1);
    const active = document.activeElement;

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sw-modal"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onKeyDown={keepTabInside}
    >
      {children}
    </dialog>
  );
}
