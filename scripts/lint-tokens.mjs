#!/usr/bin/env node
/**
 * Fail if #hex color literals appear outside the tokens file (and allowlisted paths).
 * Usage: node scripts/lint-tokens.mjs
 */

import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const ALLOW = new Set([
  'src/styles/tokens.css',
  'index.html',
]);

const HEX_RE = '#[0-9a-fA-F]{3,8}\\b';

let output = '';
try {
  output = execSync(
    `rg -n --no-heading -g '!**/node_modules/**' -g '!**/*.lock' -g '!**/dist/**' -e '${HEX_RE}' src index.html package.json 2>/dev/null || true`,
    { cwd: root, encoding: 'utf8' },
  );
} catch {
  // rg exit 1 = no matches
  output = '';
}

const offenders = output
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean)
  .filter((line) => {
    const file = line.split(':')[0] ?? '';
    if (ALLOW.has(file)) return false;
    // Comments in tokens are already allowed via file; ignore CSS var() refs without hex
    // Ignore markdown-style anchors and Tailwind arbitrary values that aren't hex (none expected)
    const content = line.slice(file.length + 1);
    // Skip lines that only mention hex inside a comment explaining tokens.css policy
    if (content.includes('tokens.css') && content.includes('#')) return false;
    return /#[0-9a-fA-F]{3,8}\b/.test(content);
  });

if (offenders.length === 0) {
  console.log('lint:tokens ok — no stray hex colors');
  process.exit(0);
}

console.error('lint:tokens failed — hex colors must live in src/styles/tokens.css:\n');
for (const line of offenders) {
  console.error(`  ${line}`);
}
process.exit(1);
