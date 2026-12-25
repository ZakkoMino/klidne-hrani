// Sestaví hru do jediného HTML souboru (dist/index.html) bez jakýchkoli externích odkazů.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const logicOnly = process.argv.includes('--logic');
mkdirSync(`${root}/build`, { recursive: true });
await build({ entryPoints: [`${root}/src/core/logic.ts`], bundle: true, format: 'esm', platform: 'neutral', outfile: `${root}/build/logic.mjs`, target: 'es2020', logLevel: 'error' });
if (!logicOnly) {
  const entry = process.argv.includes('--tools') ? 'tools' : 'main';
  const js = (await build({ entryPoints: [`${root}/src/${entry}.ts`], bundle: true, format: 'iife', target: 'chrome80', minify: entry === 'main', write: false, legalComments: 'none', logLevel: 'error', charset: 'utf8' })).outputFiles[0].text;
  const f = (n) => readFileSync(`${root}/node_modules/@fontsource/baloo-2/files/baloo-2-${n}-normal.woff2`).toString('base64');
  const uni = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212', 'latin-ext': 'U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB' };
  let faces = '';
  for (const sub of ['latin', 'latin-ext']) for (const w of [600, 800]) faces += `@font-face{font-family:"Baloo 2";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${f(`${sub}-${w}`)}) format("woff2");unicode-range:${uni[sub]}}`;
  const css = (await build({ entryPoints: [`${root}/src/ui/style.css`], minify: true, write: false, logLevel: 'error', charset: 'utf8' })).outputFiles[0].text;
  const html = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="theme-color" content="#0a1238"><title>Dračí maják</title><style>${faces}${css}</style></head>
<body><canvas id="c"></canvas><div id="ui"></div><div id="rotate" role="alert"><div>Otoč tablet na šířku</div></div><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
  const out = entry === 'main' ? 'dist/index.html' : 'build/tools.html';
  mkdirSync(dirname(`${root}/${out}`), { recursive: true });
  writeFileSync(`${root}/${out}`, html);
  console.log(`${out}: ${(html.length / 1024).toFixed(0)} kB`);
}
