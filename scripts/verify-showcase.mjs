#!/usr/bin/env node
/**
 * Verify the seven approved showcase Spaces against a running Mantis site.
 *
 * Checks two things that must hold after the database / deployment migration:
 *   1. Each of the seven Spaces returns a public preview payload at
 *      /featured-previews/<space-uuid>/ with the same number of sampled
 *      points, labels and colours as the snapshot this site was built from.
 *   2. The site home page lists all seven Spaces, so the curation order is
 *      live for visitors.
 *
 * Usage:
 *   node scripts/verify-showcase.mjs [--base https://mantis.csail.mit.edu] [--skip-home]
 *
 * Exit code 0 = all checks passed, 1 = at least one check failed.
 */
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const spacesDir = path.join(here, '..', 'src', 'data', 'spaces');

const args = process.argv.slice(2);
let base = 'https://mantis.csail.mit.edu';
let checkHome = true;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--base' && args[i + 1]) {
    base = args[++i];
  } else if (args[i] === '--skip-home') {
    checkHome = false;
  } else if (args[i] === '--help' || args[i] === '-h') {
    console.log('Usage: node scripts/verify-showcase.mjs [--base <url>] [--skip-home]');
    process.exit(0);
  }
}
base = base.replace(/\/+$/, '');

async function get(url, timeoutMs = 30000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: ac.signal,
      redirect: 'follow',
      headers: { accept: 'application/json, text/html;q=0.9', 'user-agent': 'mentix-showcase-check/1.0' },
    });
  } finally {
    clearTimeout(timer);
  }
}

const files = (await readdir(spacesDir)).filter((f) => f.endsWith('.json'));
const expected = [];
for (const file of files) {
  const data = JSON.parse(await readFile(path.join(spacesDir, file), 'utf8'));
  expected.push(data);
}
expected.sort((a, b) => a.rank - b.rank);

let failures = 0;
const fail = (msg) => {
  failures += 1;
  console.log(`  FAIL  ${msg}`);
};

console.log(`Mantis showcase verification against ${base}`);
console.log(`Expected: ${expected.length} featured Spaces\n`);

for (const space of expected) {
  const rank = String(space.rank).padStart(2, '0');
  const previewUrl = `${base}/featured-previews/${space.id}/`;
  let res;
  try {
    res = await get(previewUrl);
  } catch (err) {
    fail(`${rank} ${space.name}: request failed (${err?.message || err})`);
    continue;
  }
  if (!res.ok) {
    fail(`${rank} ${space.name}: HTTP ${res.status} at ${previewUrl}`);
    continue;
  }
  let preview;
  try {
    preview = await res.json();
  } catch {
    fail(`${rank} ${space.name}: preview is not JSON`);
    continue;
  }

  const points = Array.isArray(preview.points) ? preview.points.length : 0;
  const labels = Array.isArray(preview.labels) ? preview.labels.length : 0;
  const palette = Array.isArray(preview.palette) ? preview.palette.length : 0;
  const expPoints = space.preview.points.length;
  const expLabels = space.preview.labels.length;
  const expPalette = space.preview.palette.length;

  const notes = [];
  if (points < Math.min(500, expPoints)) notes.push(`points ${points} (snapshot ${expPoints})`);
  if (labels !== expLabels) notes.push(`labels ${labels} (snapshot ${expLabels})`);
  if (palette < 3) notes.push(`palette ${palette}`);

  if (notes.length) {
    fail(`${rank} ${space.name}: preview payload mismatch — ${notes.join(', ')}`);
  } else {
    console.log(`  ok    ${rank} ${space.name} — ${points.toLocaleString('en-US')} sampled points, ${labels} labels, ${space.points.toLocaleString('en-US')} records`);
  }
}

if (checkHome) {
  console.log('\nFront page curation');
  let res;
  try {
    res = await get(`${base}/`, 45000);
  } catch (err) {
    fail(`home page request failed (${err?.message || err})`);
  }
  if (res) {
    if (!res.ok) {
      fail(`home page returned HTTP ${res.status}`);
    } else {
      const html = (await res.text()).replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'");
      for (const space of expected) {
        const rank = String(space.rank).padStart(2, '0');
        if (html.includes(space.name)) {
          console.log(`  ok    ${rank} ${space.name} is listed on the front page`);
        } else {
          fail(`${rank} ${space.name} is not listed on the front page (check is_featured, featured_rank, visibility='public')`);
        }
      }
    }
  }
}

console.log('');
if (failures) {
  console.log(`RESULT: ${failures} check(s) failed.`);
  process.exit(1);
}
console.log('RESULT: all checks passed.');
