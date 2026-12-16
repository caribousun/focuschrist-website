'use strict';
const fs = require('node:fs');
const reader = require('../scripture-reader.js');
const scripture = require('../scripture-library.js')(require('../scripture-data/catalog.json'), null);
const rows = JSON.parse(fs.readFileSync(0, 'utf8'));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
let reviewed = 0, skipped = 0;
const failures = [];
for (const row of rows) {
  const label = row.label.replace(/\b(?:to|through)\b/gi, '-');
  const ref = reader.reference(row.href, label);
  if (!ref) { skipped++; continue; } // Preserve non-chapter resources and document routes.
  const explicit = ref.url.searchParams.has('id') || /^#p\d/.test(ref.url.hash) || !!ref.suffix;
  let refs;
  try { refs = scripture.references(label); }
  catch (e) {
    // The browser refuses these same parser errors; flag the exact change.
    failures.push([row, e.message]); continue;
  }
  if (ref.invalid) { failures.push([row, 'Invalid encoded verse selection']); continue; }
  if (!refs.length) { skipped++; continue; } // Copy labels such as "Read the chapter" make no literal verse promise.
  reviewed++;
  if (refs.some(x => x.key !== ref.key)) { failures.push([row, 'Label points to a different chapter']); continue; }
  const exact = refs.filter(x => x.verses);
  if (exact.length) {
    if (!explicit) failures.push([row, 'Verse citation has no explicit URL range']);
    else if (exact.some(x => !same(x.verses, ref.selection))) failures.push([row, 'Encoded verses do not match label']);
  } else if (explicit && refs.length === 1) {
    const only = refs[0];
    const unadorned = label.replace(/^\s*(?:read|study|see)\s+/i,'').trim();
    if (unadorned === only.text.trim()) failures.push([row, 'Chapter-only label hides an explicit verse selection']);
  }
}
for (const [row, error] of failures)
  console.error(`${row.path}:${row.line}: ${error} [${row.label}]`);
console.log(`Changed scripture links: ${rows.length}; labeled chapter checks: ${reviewed}; no comparable chapter label: ${skipped}; failures: ${failures.length}`);
if (failures.length) process.exitCode = 1;
