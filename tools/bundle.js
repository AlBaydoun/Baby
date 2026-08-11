/* Bundles the game into one self-contained HTML file.
 *
 *   node tools/bundle.js                    -> dist/index.html
 *   node tools/bundle.js --fragment out.html
 *
 * The fragment form drops the document wrapper, for hosts that supply their
 * own <html>/<head>/<body> around the page content.
 *
 * There is no build step for playing the game — index.html runs as it is.
 * This exists only to produce a single file that is easy to host or email. */

'use strict';

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

let html = read('index.html');

// A closing tag inside the inlined source would end the wrapping element early.
function guard(source, file) {
  if (/<\/(script|style)/i.test(source)) {
    throw new Error('cannot inline ' + file + ': it contains a closing script/style tag');
  }
  return source;
}

html = html.replace(/[ \t]*<link rel="stylesheet" href="([^"]+)">/, (m, href) =>
  '<style>\n' + guard(read(href), href).trimEnd() + '\n</style>');

html = html.replace(/[ \t]*<script src="([^"]+)"><\/script>\n?/g, (m, src) =>
  '<script>\n' + guard(read(src), src).trimEnd() + '\n</script>\n');

const fragment = process.argv.includes('--fragment');
const outArg = process.argv[process.argv.length - 1];
const out = outArg.endsWith('.html') && outArg !== process.argv[1]
  ? outArg
  : path.join(root, 'dist', 'index.html');

if (fragment) {
  /* keep the title and the styles from <head>, drop the document wrapper */
  const title = (html.match(/<title>[\s\S]*?<\/title>/) || [''])[0];
  const style = (html.match(/<style>[\s\S]*?<\/style>/) || [''])[0];
  const body = html.slice(html.indexOf('>', html.indexOf('<body')) + 1, html.lastIndexOf('</body>'));
  html = title + '\n' + style + '\n' + body.trim() + '\n';
}

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('wrote ' + path.relative(root, out) + ' (' + (html.length / 1024).toFixed(1) + ' KB)');
