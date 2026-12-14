import { chromium } from "playwright-core";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const OUT = "C:\\Users\\ftale\\Documents\\projects\\team-sync\\test\\fixtures\\sample-resume.pdf";

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
await page.setContent(`
  <html><head><style>body{font-family:Arial;padding:40px;font-size:14px;line-height:1.6}</style></head>
  <body>
    <h1>Alex Candidate</h1>
    <p>Full-stack engineer with five years of experience shipping web products.</p>
    <h2>EXPERIENCE</h2>
    <p>Full Stack Engineer at Initech 2020-04 - Present</p>
    <p>Built React and Node.js applications with PostgreSQL and Docker.</p>
    <h2>EDUCATION</h2>
    <p>BSc Software Engineering, University of Lisbon 2013-09 - 2017-06</p>
    <h2>SKILLS</h2>
    <p>React, TypeScript, Node.js, PostgreSQL, AWS</p>
  </body></html>
`);
await page.pdf({ path: OUT, format: "A4", printBackground: true });
await browser.close();
console.log("wrote", OUT);
