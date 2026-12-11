#!/usr/bin/env node
// Check that a component.yaml saved from the MCP server is an exact copy of the published file.
// Usage: node check-source.mjs FILE SHA256   (SHA256 = source.sha256 in the component's component.meta.json)
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const [file, expected] = process.argv.slice(2);
if (!file || !expected) { console.error('Usage: node check-source.mjs FILE SHA256'); process.exit(2); }
const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const actual = createHash('sha256').update(text).digest('hex');
if (actual !== expected.toLowerCase()) {
  console.error(`MISMATCH ${file}\n  expected ${expected}\n  actual   ${actual}`);
  process.exit(1);
}
console.log(`ok ${file}`);
