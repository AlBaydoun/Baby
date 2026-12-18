import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
import { resolve } from 'node:path';
const file = 'file://' + resolve('/home/user/Baby/selene/apps/web/dist/index.html');
// WebGL off on purpose: this pass checks the two-pane desktop layout *and*
// the no-WebGL fallback ground in one go, and keeps the CPU free for clicks.
const b = await chromium.launch({
  executablePath: undefined,
  args: ['--disable-webgl', '--disable-webgl2', '--no-sandbox'],
});
const problems = [];
const ctx = await b.newContext({ viewport: { width: 1440, height: 940 }, deviceScaleFactor: 1.4 });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));
await page.goto(file, { waitUntil: 'load' });
await page.waitForTimeout(1500);
await page.screenshot({ path: '/home/user/Baby/selene/.shots/desktop-today.png' });
await page.getByRole('tab', { name: 'Данные' }).click();
await page.waitForTimeout(1600);
await page.screenshot({ path: '/home/user/Baby/selene/.shots/desktop-data.png' });
await page.getByRole('button', { name: 'Настройки' }).click();
await page.waitForTimeout(900);
await page.screenshot({ path: '/home/user/Baby/selene/.shots/desktop-settings.png' });
await b.close();
console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'clean');
