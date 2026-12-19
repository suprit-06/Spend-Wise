import { expect, test } from "@playwright/test";

if (process.env.SPENDWISE_NARROW_VIEWPORT === "1") {
  test.use({ viewport: { width: 390, height: 844 } });
}

const now = "2026-06-15T12:00:00";
const transaction = (id, overrides = {}) => ({
  id,
  title: id,
  type: "expense",
  amount: 10,
  category: "Food",
  date: "2026-06-15",
  ...overrides,
});

async function seed(page, { transactions = [], goals = [] } = {}) {
  await page.clock.install({ time: new Date(now) });
  await page.goto("/login");
  await page.evaluate(({ transactions, goals }) => {
    localStorage.setItem("spendwise_accounts", JSON.stringify([{
      id: "qa", name: "QA User", email: "qa@example.com",
      phone: "9876543210", salt: "test", passwordHash: "test",
      createdAt: "2026-06-01T00:00:00Z",
    }]));
    sessionStorage.setItem("spendwise_session", "qa");
    localStorage.setItem("spendwise_qa_transactions", JSON.stringify(transactions));
    localStorage.setItem("spendwise_qa_goals", JSON.stringify(goals));
  }, { transactions, goals });
}

test("balance starts hidden on Home, Analytics and Profile and hides after reload", async ({ page }) => {
  await seed(page, { transactions: [transaction("Pay", { amount: 731, type: "income" })] });
  for (const path of ["/home", "/analytics", "/profile"]) {
    await page.goto(path);
    await expect(page.locator(".balance-amount").getByLabel("Balance hidden")).toBeVisible();
    await page.getByRole("button", { name: "Show balance" }).click();
    await expect(page.locator(".balance-amount").getByRole("heading")).toContainText("731");
    await page.getByRole("button", { name: "Hide balance" }).click();
    await expect(page.locator(".balance-amount").getByLabel("Balance hidden")).toBeVisible();
    await page.getByRole("button", { name: "Show balance" }).click();
    await page.reload();
    await expect(page.getByRole("button", { name: "Show balance" })).toBeVisible();
  }
});

test("Assistant reveals balance when asked", async ({ page }) => {
  await seed(page, { transactions: [transaction("Pay", { amount: 731, type: "income" })] });
  await page.goto("/assistant");
  await expect(page.getByText(/Your recorded balance is/)).toHaveCount(0);
  await page.getByRole("button", { name: "What is my balance?" }).click();
  await expect(page.getByText(/Your recorded balance is.*731/)).toBeVisible();
});

test("custom expense category can be budgeted and counted after reload", async ({ page }) => {
  await seed(page);
  await page.goto("/transactions");
  await page.getByRole("button", { name: "Add transaction", exact: true }).click();
  await page.getByLabel("Custom category", { exact: true }).fill("QA Pocket");
  await page.getByRole("button", { name: "Add category", exact: true }).click();
  await expect(page.getByLabel("Category", { exact: true })).toHaveValue("QA Pocket");
  await page.getByRole("button", { name: "Close transaction form" }).click();

  await page.goto("/budget");
  await page.getByLabel("Budget category").selectOption("QA Pocket");
  await page.getByPlaceholder(/Monthly limit/).fill("200");
  await page.getByRole("button", { name: "Set budget" }).click();

  await page.goto("/transactions");
  await page.getByRole("button", { name: "Add transaction", exact: true }).click();
  await page.getByLabel("Category", { exact: true }).selectOption("QA Pocket");
  await page.getByLabel("Transaction name").fill("QA purchase");
  await page.getByLabel("Amount", { exact: true }).fill("37");
  await page.getByRole("button", { name: "Save transaction" }).click();

  await page.goto("/budget");
  const budget = page.getByRole("article").filter({ hasText: "QA Pocket" });
  await page.reload();
  await expect(budget.getByRole("heading", { level: 2 })).toContainText("37.00");
  await expect(budget).toContainText("200.00");
  await page.goto("/analytics");
  await expect(page.getByText("QA Pocket", { exact: true })).toBeVisible();
});

test("spending headline and chart use the same six calendar months", async ({ page }) => {
  await seed(page, { transactions: [
    transaction("Older", { date: "2025-12-31", amount: 20 }),
    transaction("First", { date: "2026-01-01", amount: 11 }),
    transaction("Last", { date: "2026-06-30", amount: 17 }),
    transaction("Future month", { date: "2026-07-01", amount: 19 }),
    transaction("Income", { date: "2026-01-01", amount: 42, type: "income" }),
  ] });
  await page.goto("/home");
  const card = page.locator(".spending-card");
  await expect(card.locator(".expense-summary h2")).toContainText("28.00");
  await expect(card.locator(".chart-bar-fill")).toHaveCount(6);
  await expect(card.locator(".chart-bar-fill").first()).toHaveAttribute("title", /Jan: .*11.00/);
  await expect(card.locator(".chart-bar-fill").last()).toHaveAttribute("title", /Jun: .*17.00/);
});

test("dashboard Add opens a form, cancel saves nothing, and save creates one row", async ({ page }) => {
  await seed(page);
  await page.goto("/home");
  const add = page.locator("header").getByRole("button", { name: "Add transaction", exact: true });
  await add.click();
  await expect(page).toHaveURL(/\/transactions$/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close transaction form" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/home");
  await add.click();
  await page.getByLabel("Transaction name").fill("One entry");
  await page.getByLabel("Amount", { exact: true }).fill("25");
  await page.getByRole("button", { name: "Save transaction" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.goto("/transactions");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("tbody tr")).toHaveCount(1);
});

test("goal actions have keyboard-accessible names and require delete confirmation", async ({ page }) => {
  await seed(page, { goals: [{ id: "goal", name: "Emergency", target: 500, saved: 0 }] });
  await page.goto("/goals");
  const remove = page.getByRole("button", { name: "Delete goal: Emergency" });
  const contribute = page.getByRole("button", { name: "Add savings to Emergency" });
  await page.getByRole("button", { name: "Create goal" }).focus();
  await page.keyboard.press("Tab");
  await expect(remove).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByPlaceholder(/Add savings/)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(contribute).toBeFocused();
  await page.getByPlaceholder(/Add savings/).fill("35");
  await contribute.press("Enter");
  await expect(page.getByRole("article")).toContainText("35.00");

  await remove.press("Enter");
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("heading", { name: "Emergency" })).toBeVisible();
  await remove.press("Enter");
  await page.getByRole("dialog").getByRole("button", { name: "Delete goal", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Emergency" })).toHaveCount(0);
});

test("Show more adds six rows at a time and an edit expires at 30 minutes", async ({ page }) => {
  const current = new Date(now).getTime();
  await seed(page, { transactions: Array.from({ length: 13 }, (_, index) =>
    transaction("Item " + index, { createdAt: new Date(current - index * 60000).toISOString() })
  ) });
  await page.goto("/transactions");
  const rows = page.locator("tbody tr");
  const more = page.getByRole("button", { name: "Show more" });
  await expect(rows).toHaveCount(6);
  await more.click();
  await expect(rows).toHaveCount(12);
  await more.click();
  await expect(rows).toHaveCount(13);
  await expect(more).toHaveCount(0);
  await page.getByPlaceholder("Search transactions...").fill("Item");
  await expect(rows).toHaveCount(6);
  await page.getByPlaceholder("Search transactions...").clear();

  await page.getByRole("button", { name: "Edit transaction: Item 0", exact: true }).click();
  await page.getByLabel("Transaction name").fill("Updated");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Updated", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit transaction: Updated", exact: true }).click();
  await page.clock.fastForward(30 * 60 * 1000);
  await expect(page.getByRole("button", { name: "Save changes" })).toBeDisabled();
  await expect(page.getByRole("alert")).toContainText("30-minute edit window has ended");
});

test("Add and Edit trap keyboard focus and restore their openers", async ({ page }) => {
  const recent = transaction("Keyboard sample", { createdAt: new Date(now).toISOString() });
  await seed(page, { transactions: [recent] });
  await page.goto("/transactions");
  const add = page.getByRole("button", { name: "Add transaction", exact: true });
  const edit = page.getByRole("button", { name: "Edit transaction: Keyboard sample" });
  const title = page.getByRole("textbox", { name: "Transaction name" });
  const close = page.getByRole("button", { name: "Close transaction form" });

  for (const [opener, saveName] of [[add, "Save transaction"], [edit, "Save changes"]]) {
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(title).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("button", { name: saveName })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(title).toBeFocused();
    await page.keyboard.type(" cancelled");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(opener).toBeFocused();
  }
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.getByText("Keyboard sample", { exact: true })).toBeVisible();

  for (const opener of [add, edit]) {
    await opener.click();
    await expect(title).toBeFocused();
    await close.click();
    await expect(opener).toBeFocused();
  }

  await page.goto("/home");
  await page.getByRole("button", { name: "Add transaction", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(title).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(add).toBeFocused();
});

test("filtering and Show more preserve date-first ordering and stable ties", async ({ page }) => {
  const created = new Date(now).getTime();
  const samples = [
    transaction("QA December", { date: "2026-12-01", createdAt: new Date(created - 3000).toISOString() }),
    transaction("QA June", { date: "2026-06-01", createdAt: new Date(created).toISOString() }),
    transaction("QA July", { date: "2026-07-01", createdAt: new Date(created - 1000).toISOString() }),
    transaction("QA Older November", { date: "2026-11-01", createdAt: new Date(created - 2000).toISOString() }),
    transaction("QA Newer November", { date: "2026-11-01", createdAt: new Date(created - 1000).toISOString() }),
    transaction("QA September A", { date: "2026-09-01" }),
    transaction("QA September B", { date: "2026-09-01" }),
    transaction("QA Income", { date: "2026-10-01", type: "income" }),
  ];
  await seed(page, { transactions: samples });
  await page.goto("/transactions");
  const names = page.locator("tbody tr td:first-child");
  const first = ["QA December", "QA Newer November", "QA Older November", "QA Income", "QA September A", "QA September B"];
  await expect(names).toHaveText(first);
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(names).toHaveText([...first, "QA July", "QA June"]);
  await page.getByRole("combobox", { name: "Filter by transaction type" }).selectOption("expense");
  await expect(names).toHaveText(["QA December", "QA Newer November", "QA Older November", "QA September A", "QA September B", "QA July"]);
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(names.last()).toHaveText("QA June");
  await page.getByRole("textbox", { name: "Search transactions" }).fill("November");
  await expect(names).toHaveText(["QA Newer November", "QA Older November"]);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("spendwise_qa_transactions")));
  expect(stored).toEqual(samples);
});

test("remaining amount inputs have distinct accessible names", async ({ page }) => {
  await seed(page, { goals: [
    { id: "one", name: "Emergency", target: 500, saved: 0 },
    { id: "two", name: "Travel", target: 800, saved: 0 },
  ] });
  await page.goto("/budget");
  await expect(page.getByRole("spinbutton", { name: "Budget limit" })).toBeVisible();
  await page.goto("/goals");
  await expect(page.getByRole("spinbutton", { name: "Goal target amount" })).toBeVisible();
  for (const name of ["Emergency", "Travel"]) {
    await expect(page.getByRole("spinbutton", { name: "Contribution amount for " + name })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add savings to " + name })).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete goal: " + name })).toBeVisible();
  }
});

test("dark is the default and app dialogs follow an explicitly saved light theme", async ({ page }) => {
  await seed(page, { goals: [{ id: "one", name: "Emergency", target: 500, saved: 0 }] });
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-theme", "dark");
  await page.goto("/transactions");
  await page.getByRole("button", { name: "Add transaction", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCSS("background-color", "rgb(34, 44, 37)");
  await page.keyboard.press("Escape");

  await page.goto("/goals");
  await page.getByRole("button", { name: "Delete goal: Emergency" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveCSS("background-color", "rgb(34, 44, 37)");
  await expect(dialog.getByRole("button", { name: "Delete goal", exact: true })).toHaveCSS("background-color", "rgb(72, 46, 43)");
  await page.keyboard.press("Escape");

  await page.goto("/profile?tab=settings");
  await page.getByRole("button", { name: "Delete account", exact: true }).click();
  await expect(dialog).toHaveCSS("background-color", "rgb(34, 44, 37)");
  await page.keyboard.press("Escape");
  await page.getByLabel("Appearance").selectOption("light");
  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(dialog).toHaveCSS("background-color", "rgb(252, 253, 251)");
  await page.keyboard.press("Escape");
  await page.goto("/transactions");
  await page.getByRole("button", { name: "Add transaction", exact: true }).click();
  await expect(dialog).toHaveCSS("background-color", "rgb(252, 253, 251)");
});

test("dark table rows keep readable colors on hover and keyboard focus", async ({ page }) => {
  await seed(page, { transactions: [transaction("QA hovered row")] });
  await page.goto("/transactions");
  const row = page.getByRole("row", { name: /QA hovered row/ });
  await row.hover();
  await expect(row).toHaveCSS("background-color", "rgb(45, 57, 48)");
  await expect(row.getByRole("cell", { name: "QA hovered row", exact: true })).toHaveCSS("color", "rgb(238, 244, 237)");
  await page.getByRole("heading", { name: "Transactions." }).hover();
  await row.getByRole("button", { name: "Delete transaction: QA hovered row" }).focus();
  await expect(row).toHaveCSS("background-color", "rgb(45, 57, 48)");
});

test("all five dropdown pickers follow the theme and support keyboard selection", async ({ page }) => {
  await seed(page);
  await page.goto("/transactions");
  const filter = page.getByRole("combobox", { name: "Filter by transaction type" });
  await filter.focus();
  await page.keyboard.press("Space");
  await expect(filter).toHaveJSProperty("value", "all");
  await expect.poll(() => filter.evaluate((element) => element.matches(":open"))).toBe(true);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(filter).toHaveValue("income");

  async function checkPicker(control, color) {
    await control.click();
    await expect.poll(() => control.evaluate((element) => element.matches(":open"))).toBe(true);
    expect(await control.evaluate((element) =>
      getComputedStyle(element, "::picker(select)").backgroundColor
    )).toBe(color);
    await page.keyboard.press("Escape");
    await expect.poll(() => control.evaluate((element) => element.matches(":open"))).toBe(false);
  }

  const darkPanel = "rgb(34, 44, 37)";
  await checkPicker(filter, darkPanel);
  await page.getByRole("button", { name: "Add transaction", exact: true }).click();
  await checkPicker(page.getByRole("combobox", { name: "Transaction type", exact: true }), darkPanel);
  await expect(page.getByRole("dialog")).toBeVisible();
  await checkPicker(page.getByRole("combobox", { name: "Category", exact: true }), darkPanel);
  await page.getByRole("button", { name: "Close transaction form" }).click();
  await page.goto("/budget");
  await checkPicker(page.getByRole("combobox", { name: "Budget category" }), darkPanel);
  await page.goto("/profile?tab=settings");
  const appearance = page.getByRole("combobox", { name: "Appearance" });
  await checkPicker(appearance, darkPanel);
  await appearance.selectOption("light");
  await checkPicker(appearance, "rgb(252, 253, 251)");
});

test("expense amounts meet dark-mode contrast on regular and hovered rows", async ({ page }) => {
  await seed(page, { transactions: [
    transaction("QA contrast expense"),
    transaction("QA contrast income", { type: "income" }),
  ] });
  await page.goto("/transactions");
  const row = page.getByRole("row", { name: /QA contrast expense/ });
  const amount = row.locator(".sw-expense");
  const heading = page.getByRole("heading", { name: "Transactions." });

  async function measure() {
    return amount.evaluate((cell) => {
      const color = getComputedStyle(cell).color;
      let background;
      for (let node = cell; node; node = node.parentElement) {
        const candidate = getComputedStyle(node).backgroundColor;
        if (candidate !== "rgba(0, 0, 0, 0)") {
          background = candidate;
          break;
        }
      }
      function luminance(rgb) {
        const channels = rgb.match(/\d+/g).slice(0, 3).map((channel) => {
          const value = Number(channel) / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
      }
      const values = [luminance(color), luminance(background)];
      return { color, background, ratio: (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05) };
    });
  }

  await heading.hover();
  const normal = await measure();
  await row.hover();
  const hovered = await measure();
  for (const [state, result, background] of [
    ["normal", normal, "rgb(34, 44, 37)"],
    ["hovered", hovered, "rgb(45, 57, 48)"],
  ]) {
    expect(result.color).toBe("rgb(242, 188, 179)");
    expect(result.background).toBe(background);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
    console.log(`Expense contrast (${state}): ${result.ratio.toFixed(2)}:1`);
  }
  await expect(page.locator(".sw-income")).toHaveCSS("color", "rgb(99, 135, 107)");

  await page.goto("/profile?tab=settings");
  await page.getByLabel("Appearance").selectOption("light");
  await page.goto("/transactions");
  await heading.hover();
  await expect(amount).toHaveCSS("color", "rgb(180, 125, 113)");
  await row.hover();
  await expect(amount).toHaveCSS("color", "rgb(180, 125, 113)");
  await expect(row).toHaveCSS("background-color", "rgb(238, 242, 235)");
});
