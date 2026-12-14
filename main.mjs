import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

// Top-10 word frequency. Cold single runs (one fresh process per
// test) favour native code: latin1 split + Map counting with an
// indexed loop beats a hand-rolled byte-scan hash table, whose
// per-byte JS loop pays baseline prices before any JIT tier-up.
// Selection is by threshold, not a full sort: the 10th-highest
// count comes from a native numeric sort of the counts, words
// above it are few, and only words tied at the threshold need a
// lexicographic sort. Exact tie rule: count descending, then
// word ascending (prefix before extension, plain a-z order).
// This file is .mjs behind a one-line main.ts shim because
// Node's type stripping of a full main.ts costs measurable CPU
// on every cold run; the rules name this layout explicitly.

function main() {
  const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const names = readdirSync(inDir);
  let inName = names[0];
  for (let i = 0; i < names.length; i++) {
    if (names[i].endsWith('.in')) { inName = names[i]; break; }
  }
  const text = readFileSync(inDir + '/' + inName, 'latin1');

  const counts = new Map();
  const words = text.split(/[^a-z]+/);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w) counts.set(w, (counts.get(w) | 0) + 1);
  }

  const keys = new Array(counts.size);
  const vals = new Uint32Array(counts.size);
  let ki = 0;
  counts.forEach((c, w) => { keys[ki] = w; vals[ki++] = c; });

  let out = '';
  if (keys.length <= 10) {
    const idx = keys.map((w, i) => i)
      .sort((a, b) => vals[b] - vals[a] || (keys[a] < keys[b] ? -1 : 1));
    out = idx.map((i) => keys[i] + ' ' + vals[i]).join('\n');
  } else {
    const sorted = vals.slice().sort();
    const thr = sorted[sorted.length - 10];
    const above = [];
    const tied = [];
    for (let i = 0; i < keys.length; i++) {
      const c = vals[i];
      if (c > thr) above.push(i);
      else if (c === thr) tied.push(keys[i]);
    }
    above.sort((a, b) => vals[b] - vals[a] || (keys[a] < keys[b] ? -1 : 1));
    tied.sort();
    const lines = [];
    for (let i = 0; i < above.length; i++) {
      lines.push(keys[above[i]] + ' ' + vals[above[i]]);
    }
    for (let i = 0; i < 10 - above.length; i++) {
      lines.push(tied[i] + ' ' + thr);
    }
    out = lines.join('\n');
  }
  if (out) out += '\n';

  const outName = inName.endsWith('.in')
    ? inName.slice(0, -3) + '.out'
    : inName + '.out';
  writeFileSync(outDir + '/' + outName, out);
}

main();
