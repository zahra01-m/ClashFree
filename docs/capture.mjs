// Takes all README screenshots. Start the 3 services (after `npm run seed`), then from the repo root:
//   npm install --no-save playwright && npx playwright install chromium && node docs/capture.mjs
import { chromium } from 'playwright';

const BASE = process.env.APP_URL || 'http://localhost:5173';
const OUT = 'docs/screenshots';
const browser = await chromium.launch();

async function session(theme = 'light', storageState) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 850 }, storageState });
  await context.addInitScript((t) => localStorage.setItem('cf-theme', t), theme);
  return context.newPage();
}

async function shot(page, name) {
  await page.waitForTimeout(2500); // let data and animations finish
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log('saved', name);
}

async function login(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.fill('input[type=email]', email);
  await page.fill('input[autocomplete=current-password]', password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  try {
    await page.waitForURL((url) => !url.pathname.endsWith('/login'), { timeout: 60000 });
  } catch (error) {
    console.log(`Login failed for ${email}. Page says:\n`, await page.locator('main').innerText());
    throw error;
  }
}

const guest = await session();
for (const name of ['login', 'register']) {
  await guest.goto(`${BASE}/${name}`);
  await shot(guest, name);
}

const admin = await session();
await login(admin, 'admin@clashfree.com', 'admin123');
await admin.goto(`${BASE}/timetable`);
await admin.getByRole('button', { name: 'Generate timetable' }).click();
await admin.getByRole('button', { name: 'Generate', exact: true }).click();
await admin.getByText('sessions placed').waitFor({ timeout: 90000 });
await admin.waitForTimeout(4000); // let the toast disappear
await shot(admin, 'timetable');
for (const [path, name] of [['dashboard', 'dashboard'], ['data', 'manage-data'], ['system', 'system']]) {
  await admin.goto(`${BASE}/${path}`);
  await shot(admin, name);
}

// reuse the admin login instead of logging in a second time
const dark = await session('dark', await admin.context().storageState());
await dark.goto(`${BASE}/dashboard`);
await shot(dark, 'dashboard-dark');

const student = await session();
await login(student, 'student7a@clashfree.com', 'student123');
await student.goto(`${BASE}/my-timetable`);
await shot(student, 'student-view');

await browser.close();
