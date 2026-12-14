import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = "http://localhost:3000";
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();

page.on("pageerror", (error) => console.log(`[pageerror] ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") console.log(`[console:error] ${message.text()}`);
});

await page.goto(`${BASE}/signup`, { waitUntil: "networkidle", timeout: 30_000 });
const email = `browser-${Date.now()}@example.com`;
await page.fill("#name", "Browser Tester");
await page.fill("#email", email);
await page.fill("#password", "correct-horse-battery");
await page.getByRole("button", { name: "Create account" }).click();
await page.waitForURL("**/dashboard", { timeout: 20_000 });

try {
  await page.getByText("Welcome back").waitFor({ timeout: 15_000 });
  console.log("dashboard rendered");
} catch {
  console.log("dashboard did NOT render its heading");
}

console.log("url:", page.url());
console.log("email visible:", (await page.locator("body").innerText()).includes(email));
console.log("body text:", (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 300));
await page.screenshot({ path: "C:\\Users\\ftale\\AppData\\Local\\Temp\\opencode\\dashboard.png", fullPage: true });
await browser.close();
