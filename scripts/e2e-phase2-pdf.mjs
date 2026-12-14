import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = "http://localhost:3000";
const FIXTURE =
  "C:\\Users\\ftale\\Documents\\projects\\team-sync\\test\\fixtures\\sample-resume.pdf";

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
const errors = [];

page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

try {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle", timeout: 60_000 });
  await page.fill("#email", "ada.layered@example.com");
  await page.fill("#password", "correct-horse-battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard", { timeout: 30_000 });

  await page.goto(`${BASE}/settings/profile`, {
    waitUntil: "networkidle",
    timeout: 60_000,
  });
  await page.locator('#resume input[type="file"]').setInputFiles(FIXTURE);
  await page.getByText("sample-resume.pdf").waitFor({ timeout: 30_000 });

  const card = page
    .getByText("sample-resume.pdf")
    .locator("xpath=ancestor::div[contains(@class,'rounded-lg')][1]");
  await card.getByText("Parsed", { exact: true }).waitFor({ timeout: 120_000 });
  console.log("pdf: parsed by the worker");

  const cardText = await card.innerText();
  if (!cardText.includes("Alex Candidate")) {
    throw new Error(`Parsed summary missing from card: ${cardText}`);
  }
  console.log("pdf: parsed summary visible");

  await card.getByRole("button", { name: "Add to profile" }).click();
  await page.waitForFunction(
    () => /Added \d+ item|already on your profile/.test(document.body.innerText),
    null,
    { timeout: 30_000 }
  );
  console.log("pdf: imported into profile sections");

  await page.getByRole("tab", { name: "Experience" }).click();
  await page.getByText(/Full Stack Engineer/).first().waitFor({ timeout: 20_000 });
  await page.getByRole("tab", { name: "Education" }).click();
  await page.getByText(/University of Lisbon/).first().waitFor({ timeout: 20_000 });
  console.log("pdf: imported role and education visible");

  await page.screenshot({
    path: "C:\\Users\\ftale\\AppData\\Local\\Temp\\opencode\\phase2-pdf.png",
    fullPage: true,
  });

  console.log("errors:", errors);
  if (errors.length > 0) process.exitCode = 1;
} catch (error) {
  console.log("FAILED:", error instanceof Error ? error.message : error);
  console.log(
    "body:",
    (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 800)
  );
  await page.screenshot({
    path: "C:\\Users\\ftale\\AppData\\Local\\Temp\\opencode\\phase2-pdf-failure.png",
    fullPage: true,
  });
  process.exitCode = 1;
} finally {
  await browser.close();
}
