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
