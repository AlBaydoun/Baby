/**
 * Render the native app through React Native Web at real iPhone and iPad
 * viewports. Not a substitute for a device run, but it exercises the same
 * component tree and layout code, including the iPad two-pane split.
 *
 *   node scripts/shoot-mobile.mjs <web-export-dir> <out-dir>
 */
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

const root = resolve(process.argv[2]);
const out = resolve(process.argv[3]);
await mkdir(out, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    const file = path === '/' ? 'index.html' : path;
    const body = await readFile(join(root, file));
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(200, { 'content-type': 'text/html' }).end(await readFile(join(root, 'index.html')));
  }
}).listen(0);
const url = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const problems = [];

async function shot(name, device, tab) {
  const ctx = await browser.newContext({ ...device, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60_000);
  page.on('pageerror', (e) => problems.push(`[${name}] ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`[${name}] console: ${m.text()}`));
  await page.goto(url);
  await page.waitForTimeout(3500);
  if (tab) {
    await page.getByRole('tab', { name: tab }).click();
    await page.waitForTimeout(1500);
  }
  await page.screenshot({ path: join(out, `${name}.png`) });
  await ctx.close();
}

await shot('iphone-today', devices['iPhone 15 Pro']);
await shot('iphone-ahead', devices['iPhone 15 Pro'], 'Ahead');
await shot('ipad-portrait', devices['iPad Pro 11']);
await shot('ipad-landscape', devices['iPad Pro 11 landscape'], 'Data');

await browser.close();
server.close();
console.log(problems.length ? 'PROBLEMS:\n' + [...new Set(problems)].join('\n') : 'clean');
