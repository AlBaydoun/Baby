/**
 * Turn the single-file Vite build into an artifact-ready fragment.
 *
 * The artifact host supplies its own <!doctype>, <html>, <head> and <body>, so
 * publishing a complete document would nest one inside another. This lifts the
 * <title>, the inlined <style> blocks and everything in <body> into a flat
 * fragment, leaving dist/index.html untouched for ordinary static hosting.
 */
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, '../dist');
const source = readFileSync(resolve(dist, 'index.html'), 'utf8');

const pick = (re) => [...source.matchAll(re)].map((m) => m[0]).join('\n');

const title = source.match(/<title>[\s\S]*?<\/title>/i)?.[0] ?? '<title>Selene</title>';
const styles = pick(/<style[\s\S]*?<\/style>/gi);
// The single-file plugin hoists the inlined bundle into <head>, so collect
// scripts from the whole document and re-emit them *after* the markup — the
// entry point looks up its mount node the moment it runs.
const scripts = pick(/<script(?![^>]*\ssrc=)[^>]*>[\s\S]*?<\/script>/gi);
const bodyInner = source.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? '';

if (!bodyInner.trim()) {
  console.error('make-artifact: could not find body content in the build output.');
  process.exit(1);
}
if (/<script[^>]+\ssrc=/i.test(source)) {
  console.error('make-artifact: build still references an external script — inlining failed.');
  process.exit(1);
}
if (scripts.length < 10_000) {
  console.error(`make-artifact: inlined script looks too small (${scripts.length} bytes).`);
  process.exit(1);
}

const out = `${title}\n${styles}\n${bodyInner.trim()}\n${scripts}\n`;
const target = resolve(dist, 'artifact.html');
writeFileSync(target, out, 'utf8');

const kb = (p) => (statSync(p).size / 1024).toFixed(0);
console.log(`artifact.html written — ${kb(target)} KB (index.html ${kb(resolve(dist, 'index.html'))} KB)`);
