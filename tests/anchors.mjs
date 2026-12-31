// Brute-force redesign by a fresh constrained solve at every possible month.
// Only the ordinary profile of each additional fit is used here.
import assert from "node:assert/strict";
import { solve } from "../site/engine.mjs";
import { examples } from "../site/examples.mjs";
let state = 7219,
  trials = 0;
const rand = (n) => Math.floor(((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32) * n);
function smaller(x, y) {
  const [a, b] = x.split("/").map(BigInt),
    [c, d] = y.split("/").map(BigInt);
  return a * d < c * b;
}
const metrics = ["trend", "acceleration"];
function test(input) {
  const answer = solve(input);
  const lowest = metrics.map((key) => ({ at: null, row: answer[key].profile.at(-1) }));
  for (let i = 0; i < input.mm.length; i++) {
    if (input.anchors.includes(i)) continue;
    const r = solve({ ...input, anchors: [...input.anchors, i].sort((a, b) => a - b) });
    trials++;
    for (const [k, key] of metrics.entries()) {
      const row = r[key].profile.at(-1);
      if (smaller(row.highExact, lowest[k].row.highExact)) lowest[k] = { at: i, row };
    }
  }
  for (const [k, key] of metrics.entries()) {
    const {
      at,
      row: { low, high },
    } = lowest[k];
    assert.deepEqual(answer[key].check, { at, low, high }, JSON.stringify(input));
  }
}
for (let j = 0; j < 120; j++) {
  const n = 36 + rand(42);
  const mm = Array.from({ length: n }, (_, i) => (i >= 36 && rand(4) === 1 ? null : rand(301) - 150));
  const anchors = mm.flatMap((_, i) => (rand(25) === 0 ? [i] : []));
  if (j % 2 && !anchors.includes(n - 1)) anchors.push(n - 1);
  test({
    mm,
    anchors,
    start: "2001-03",
    budget: rand(13),
    gap: j % 5 === 0 ? 1 : 1 + rand(16),
    jump: 1 + rand(500),
    levels: 1 + rand(6),
  });
}
test(examples.synthetic);
test(examples.bay);
console.log(
  JSON.stringify({ seed: 7219, generated: 120, examples: ["synthetic", "bay"], trials, mismatches: 0 }),
);
