const { chromium } = require('playwright-core');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:5174/loginpage', { waitUntil: 'networkidle' });
  await page.screenshot({ path: '/tmp/login.png' });
  await browser.close();
})();
