import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'src');
const supportedFiles = new Set(['.astro', '.js', '.mjs', '.ts', '.tsx', '.jsx']);

function* sources(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* sources(full);
    else if (entry.isFile() && supportedFiles.has(path.extname(entry.name))) yield full;
  }
}

function resolves(importer, specifier) {
  const target = path.resolve(path.dirname(importer), specifier.split(/[?#]/, 1)[0]);
  return [target, ...['.astro', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.json', '.css', '.scss'].map((ext) => target + ext)]
    .some((candidate) => existsSync(candidate) && statSync(candidate).isFile());
}

test('Every local source import resolves (including OrderAction on the pre-order page)', () => {
  const missing = [];
  let inspected = 0;
  for (const file of sources(src)) {
    const text = readFileSync(file, 'utf8');
    // Static ES imports, including `import type`; skips bare packages and Astro virtual imports.
    const pattern = /\bimport\s+(?:[\s\S]*?\sfrom\s*)?["'](\.[^"']+)["']/g;
    for (const match of text.matchAll(pattern)) {
      const specifier = match[1];
      inspected++;
      if (!resolves(file, specifier)) {
        missing.push(`${path.relative(root, file)} -> ${specifier}`);
      }
    }
  }
  assert.ok(inspected > 10, `Expected multiple local imports but found only ${inspected}`);
  assert.deepEqual(missing, [], `Unresolved relative imports:\n${missing.join('\n')}`);
  assert.ok(existsSync(path.join(src, 'components/site/OrderAction.astro')));
});
