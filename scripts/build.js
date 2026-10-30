import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { build } from 'esbuild';

const root = resolve(import.meta.dirname, '..');

const [html, css, kitTokensCss, kitUiCss, kitIntegrationCss] = await Promise.all([
  readFile(join(root, 'src/index.html'), 'utf8'),
  readFile(join(root, 'src/style.css'), 'utf8'),
  readFile(join(root, '../videogames-kit/site-privacy/design-tokens.css'), 'utf8'),
  readFile(join(root, '../videogames-kit/styles/game-ui.css'), 'utf8'),
  readFile(join(root, '../videogames-kit/styles/integration.css'), 'utf8')
]);

const bundle = await build({
  entryPoints: [join(root, 'src/app.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  minify: true
});

const script = bundle.outputFiles[0].text;
new Script(script); // Syntax validation

const combinedCss = `${kitTokensCss}\n${kitUiCss}\n${kitIntegrationCss}\n${css}`;

let output = html.replace('<link rel="stylesheet" href="style.css">', `<style>\n${combinedCss}\n</style>`);
output = output.replace('<script type="module" src="app.js"></script>', `<script>\n${script}\n</script>`);

const bytes = Buffer.byteLength(output, 'utf8');
const sha256 = createHash('sha256').update(output, 'utf8').digest('hex');

if (bytes > 200000) {
  throw new Error(`Budget di 200 KB superato: ${bytes} byte`);
}

await mkdir(join(root, 'dist'), { recursive: true });
await writeFile(join(root, 'dist/index.html'), output, 'utf8');

await mkdir(join(root, 'artifacts'), { recursive: true });
const receipt = {
  generated_at: new Date().toISOString(),
  bytes,
  sha256
};
await writeFile(join(root, 'artifacts/build.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');

console.log(`Build completata: dist/index.html (${bytes} byte, sha256: ${sha256})`);
