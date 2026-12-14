import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = "http://localhost:3000";

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
const errors = [];

page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});

async function theme() {
  return page.evaluate(() => ({
    attr: document.documentElement.dataset.theme,
    stored: localStorage.getItem("team-sync-theme"),
    background: getComputedStyle(document.body).backgroundColor,
    foreground: getComputedStyle(document.body).color,
  }));
}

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

  console.log("sage:", await theme());
  await page.screenshot({
    path: "C:\\Users\\ftale\\AppData\\Local\\Temp\\opencode\\theme-sage.png",
    fullPage: false,
  });

  await page.getByLabel("Color theme").click();
  await page.getByRole("option", { name: "Cal" }).click();
  await page.waitForTimeout(300);
  console.log("cal:", await theme());
  await page.screenshot({
    path: "C:\\Users\\ftale\\AppData\\Local\\Temp\\opencode\\theme-cal.png",
    fullPage: false,
  });

  await page.reload({ waitUntil: "networkidle" });
  console.log("cal after reload:", await theme());

  await page.getByLabel("Color theme").click();
  await page.getByRole("option", { name: "Hybrid" }).click();
  await page.waitForTimeout(300);
  console.log("hybrid:", await theme());
  await page.screenshot({
    path: "C:\\Users\\ftale\\AppData\\Local\\Temp\\opencode\\theme-hybrid.png",
    fullPage: false,
  });

  // Leave the browser on the default theme for later checks.
  await page.getByLabel("Color theme").click();
  await page.getByRole("option", { name: "Sage" }).click();
  await page.waitForTimeout(300);

  console.log("errors:", errors);
  if (errors.length > 0) process.exitCode = 1;
} catch (error) {
  console.log("FAILED:", error instanceof Error ? error.message : error);
  await page.screenshot({
    path: "C:\\Users\\ftale\\AppData\\Local\\Temp\\opencode\\theme-failure.png",
  });
  process.exitCode = 1;
} finally {
  await browser.close();
}
