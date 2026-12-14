import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = "http://localhost:3000";
const FIXTURE =
  "C:\\Users\\ftale\\Documents\\projects\\team-sync\\test\\fixtures\\sample-resume.docx";

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
const errors = [];

page.on("pageerror", (error) => {
  errors.push(`pageerror: ${error.message}`);
});
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});

try {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle", timeout: 60_000 });
  await page.fill("#email", "ada.layered@example.com");
  await page.fill("#password", "correct-horse-battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard", { timeout: 30_000 });
  await page.getByText("Profile strength").waitFor({ timeout: 20_000 });
  console.log("dashboard: profile strength visible");

  await page.goto(`${BASE}/settings/profile`, {
    waitUntil: "networkidle",
    timeout: 60_000,
  });
  await page.getByRole("heading", { name: "Profile settings" }).waitFor();
  console.log("profile: page loaded");

  await page.locator('#resume input[type="file"]').setInputFiles(FIXTURE);
  await page.getByText("sample-resume.docx").waitFor({ timeout: 30_000 });
  console.log("resume: row visible after upload");

  await page
    .getByText("Parsed", { exact: true })
    .first()
    .waitFor({ timeout: 120_000 });
  console.log("resume: parsed by the worker");

  const importButton = page
    .getByRole("button", { name: "Add to profile" })
    .first();
  await importButton.waitFor({ timeout: 20_000 });
  await importButton.click();
  await page.waitForFunction(
    () => /Added \d+ item|already on your profile/.test(document.body.innerText),
    null,
    { timeout: 30_000 }
  );
  console.log("resume: imported into profile sections");

  await page.getByRole("tab", { name: "Skills" }).click();
  await page.getByText("TypeScript", { exact: true }).first().waitFor({
    timeout: 20_000,
  });
  console.log("skills: imported TypeScript visible");

  await page.getByRole("tab", { name: "Experience" }).click();
  await page.getByRole("button", { name: "Add role" }).first().click();
  const title = `QA Engineer ${Date.now().toString().slice(-5)}`;
  await page.getByPlaceholder("Senior backend engineer").fill(title);
  await page.getByPlaceholder("Acme", { exact: true }).fill("Browser Labs");
  await page.getByPlaceholder("Remote / Berlin").fill("Remote");
  await page.getByPlaceholder("2022-03").fill("2023-01");
  await page.getByPlaceholder("2024-08").fill("2024-06");
  await page
    .locator("form")
    .getByRole("button", { name: "Add role" })
    .click();
  await page.getByText(new RegExp(title)).waitFor({ timeout: 20_000 });
  console.log("experience: created through the UI");

  const body = await page.locator("body").innerText();
  if (!body.includes("Profile strength")) {
    throw new Error("Profile strength card disappeared from settings");
  }

  await page.screenshot({
    path: "C:\\Users\\ftale\\AppData\\Local\\Temp\\opencode\\phase2-profile.png",
    fullPage: true,
  });

  await page.goto(`${BASE}/dashboard`, {
    waitUntil: "networkidle",
    timeout: 60_000,
  });
  await page.getByText("Profile strength").waitFor({ timeout: 20_000 });
  console.log("dashboard: completion still visible after changes");

  if (errors.length > 0) {
    console.log("browser errors:", errors);
    process.exitCode = 1;
  } else {
    console.log("browser errors: none");
  }
} catch (error) {
  console.log("FAILED:", error instanceof Error ? error.message : error);
  console.log(
    "body:",
    (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 800)
  );
  await page.screenshot({
    path: "C:\\Users\\ftale\\AppData\\Local\\Temp\\opencode\\phase2-failure.png",
    fullPage: true,
  });
  process.exitCode = 1;
} finally {
  await browser.close();
}
