/**
 * Load the built app in Chromium, click through every tab, and capture
 * screenshots plus any console errors. Used to actually look at the thing
 * rather than assume the build worked.
 *
 * Software WebGL (swiftshader) cannot keep up with the raymarcher *and* stay
 * responsive to input, so the interactive passes run with reduced motion —
 * which is also the code path where the orb renders a few frames and then
 * parks itself. One separate pass leaves motion on to check the live surface.
 *
 *   node scripts/shoot.mjs [outDir]
 */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const file = 'file://' + resolve(here, '../apps/web/dist/index.html');
const out = resolve(process.argv[2] ?? resolve(here, '../.shots'));
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? undefined,
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
});

const problems = [];

async function shoot(name, { viewport, motion = 'reduce', scale = 2, steps, settle = 1800 }) {
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: scale,
    reducedMotion: motion,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(45_000);
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`[${name}] console: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`[${name}] pageerror: ${e.message}`));
  await page.goto(file, { waitUntil: 'load' });
  await page.waitForTimeout(settle);
  if (steps) await steps(page);
  await page.screenshot({ path: resolve(out, `${name}.png`) });
  await ctx.close();
}

const phone = { width: 402, height: 874 };

// Live surface, no interaction required.
await shoot('phone-today-live', { viewport: phone, motion: 'no-preference', settle: 4000 });

for (const tab of ['Цикл', 'Запись', 'Прогноз', 'Данные']) {
  await shoot(`phone-${tab.toLowerCase()}`, {
    viewport: phone,
    steps: async (page) => {
      await page.getByRole('tab', { name: tab }).click();
      await page.waitForTimeout(1400);
    },
  });
}

await shoot('phone-data-scrolled', {
  viewport: phone,
  steps: async (page) => {
    await page.getByRole('tab', { name: 'Данные' }).click();
    await page.waitForTimeout(1200);
    await page.mouse.wheel(0, 1500);
    await page.waitForTimeout(900);
  },
});

await shoot('desktop', {
  viewport: { width: 1440, height: 900 },
  scale: 1.5,
  steps: async (page) => {
    await page.getByRole('tab', { name: 'Данные' }).click();
    await page.waitForTimeout(1400);
  },
});

await shoot('settings', {
  viewport: phone,
  steps: async (page) => {
    await page.getByRole('button', { name: 'Настройки' }).click();
    await page.waitForTimeout(800);
  },
});

await browser.close();

if (problems.length) {
  console.error('PROBLEMS:\n' + problems.join('\n'));
  process.exit(1);
}
console.log('clean — screenshots in ' + out);
