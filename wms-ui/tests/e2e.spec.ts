import { expect, Page, test } from "@playwright/test";

const API_URL = (
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

const ADMIN_USER = process.env.EVAL_ADMIN_USERNAME || "demo_admin";
const ADMIN_PASS = process.env.EVAL_ADMIN_PASSWORD || "";
const AUDITOR_USER = process.env.EVAL_AUDITOR_USERNAME || "demo_auditor";
const AUDITOR_PASS = process.env.EVAL_AUDITOR_PASSWORD || "";
const TECH_USER = process.env.EVAL_TECHNICIAN_USERNAME || "demo_technician";
const TECH_PASS = process.env.EVAL_TECHNICIAN_PASSWORD || "";

async function loginViaUI(page: Page, username: string, password: string) {
  await page.goto("/login");
  await page.getByTestId("login-username").fill(username);
  await page.getByTestId("login-password").fill(password);
  await page.getByTestId("login-submit").click();
  await expect(page.getByTestId("grid")).toBeVisible();
}

test.describe("Warehouse Management System E2E", () => {
  test("1. Technician loads a pallet and unloads it", async ({ page }) => {
    const runId = Date.now().toString().slice(-5);
    const palletNum = `P-E2E-${runId}`;
    const barcode = `BC-E2E-${runId}`;

    await loginViaUI(page, TECH_USER, TECH_PASS);

    await page.getByTestId("load-open").first().click();
    await page.getByTestId("load-pallet-number").fill(palletNum);
    await page.getByTestId("load-barcode").fill(barcode);
    await page.getByTestId("load-item-name").fill("E2E Motor");
    await page.getByTestId("load-next").click();

    await page.getByTestId("load-quantity").fill("5");
    const targetCode = await page.getByTestId("load-destination").inputValue();
    await page.getByTestId("load-next").click();

    await page.getByTestId("load-confirm").click();

    await expect(page.getByTestId(`cell-${targetCode}`)).toContainText(palletNum);

    await page.getByTestId(`cell-${targetCode}`).click();
    await page.getByTestId("unload-open").click();
    await page.getByTestId("unload-confirm").click();

    await expect(page.getByTestId(`cell-${targetCode}`)).toContainText("FREE");
  });

  test("2. Duplicate pallet number shows validation error", async ({ page }) => {
    await loginViaUI(page, TECH_USER, TECH_PASS);
    await page.getByTestId("load-open").first().click();
    await page.getByTestId("load-pallet-number").fill("P-1001");
    await page.getByTestId("load-barcode").fill("BC-DUP-999");
    await page.getByTestId("load-item-name").fill("Dup Item");
    await page.getByTestId("load-next").click();
    await page.getByTestId("load-next").click();
    await page.getByTestId("load-confirm").click();

    await expect(page.getByTestId("load-dialog").getByRole("alert")).toBeVisible();
  });

  test("3. Auditor sees read-only map and direct POST returns 403", async ({
    page,
    request,
  }) => {
    await loginViaUI(page, AUDITOR_USER, AUDITOR_PASS);
    await expect(page.getByTestId("load-open")).toHaveCount(0);

    const loginRes = await request.post(`${API_URL}/api/auth/login/`, {
      data: { username: AUDITOR_USER, password: AUDITOR_PASS },
    });
    const { access } = await loginRes.json();

    const postRes = await request.post(`${API_URL}/api/pallets/`, {
      headers: { Authorization: `Bearer ${access}` },
      data: {
        pallet_number: "P-FORBID",
        barcode: "BC-FORBID",
        item_name: "Blocked",
        quantity: 1,
        location_code: "A3",
      },
    });
    expect(postRes.status()).toBe(403);
  });

  test("4. Auditor dashboard shows 7 history points", async ({ page }) => {
    await loginViaUI(page, AUDITOR_USER, AUDITOR_PASS);
    await page.getByTestId("nav-dashboard").first().click();
    await expect(page.getByTestId("chart")).toBeVisible();
    await expect(page.getByTestId("history-bar")).toHaveCount(7);
  });

  test("5. Cross-session sync updates within 5 seconds", async ({ browser }) => {
    const runId = Date.now().toString().slice(-5);
    const palletNum = `P-SYNC-${runId}`;
    const barcode = `BC-SYNC-${runId}`;

    const techCtx = await browser.newContext();
    const audCtx = await browser.newContext();
    const techPage = await techCtx.newPage();
    const audPage = await audCtx.newPage();

    await loginViaUI(techPage, TECH_USER, TECH_PASS);
    await loginViaUI(audPage, AUDITOR_USER, AUDITOR_PASS);

    await techPage.getByTestId("load-open").first().click();
    await techPage.getByTestId("load-pallet-number").fill(palletNum);
    await techPage.getByTestId("load-barcode").fill(barcode);
    await techPage.getByTestId("load-item-name").fill("Sync Item");
    await techPage.getByTestId("load-next").click();
    const targetCode = await techPage.getByTestId("load-destination").inputValue();
    await techPage.getByTestId("load-next").click();
    await techPage.getByTestId("load-confirm").click();

    await expect(audPage.getByTestId(`cell-${targetCode}`)).toContainText(
      palletNum,
      { timeout: 5000 }
    );

    // Cleanup
    await techPage.getByTestId(`cell-${targetCode}`).click();
    await techPage.getByTestId("unload-open").click();
    await techPage.getByTestId("unload-confirm").click();

    await techCtx.close();
    await audCtx.close();
  });

  test("6. Mobile viewport fits 5x5 grid without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await loginViaUI(page, TECH_USER, TECH_PASS);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
    await expect(page.getByTestId("load-open").last()).toBeVisible();
  });

  test("7. Unauthenticated access to /dashboard redirects to /login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("8. Admin navigates Shuttle, Pallets, Movements, and Users pages", async ({
    page,
  }) => {
    await loginViaUI(page, ADMIN_USER, ADMIN_PASS);

    await page.goto("/shuttle");
    await expect(page.getByText("SH-01")).toBeVisible();

    await page.goto("/pallets");
    await expect(page.getByRole("heading", { name: "Pallets" })).toBeVisible();

    await page.goto("/movements");
    await expect(page.getByRole("heading", { name: "Movements" })).toBeVisible();

    await page.goto("/users");
    await expect(page.getByRole("heading", { name: "Users" })).toBeVisible();
    await expect(page.getByText(ADMIN_USER).first()).toBeVisible();
  });

  test("9. Technician is blocked from /users (RBAC)", async ({ page }) => {
    await loginViaUI(page, TECH_USER, TECH_PASS);
    await page.goto("/users");
    await expect(page.getByRole("heading", { name: "Users" })).not.toBeVisible();
  });
});
