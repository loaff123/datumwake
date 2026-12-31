import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { solve, parseInput } from "../site/engine.mjs";
import { examples } from "../site/examples.mjs";
const x = examples.synthetic,
  s = JSON.stringify(x);
const bad = [
  { start: "2022-13" },
  { start: "9999-01" },
  { start: "0980-01" },
  { mm: x.mm.slice(0, 35) },
  { mm: Array(2401).fill(0) },
  { mm: x.mm.map((v, i) => (i % 12 === 4 ? null : v)) },
  { mm: [true, ...x.mm] },
  { mm: [100001, ...x.mm] },
  { anchors: [2, 1] },
  { anchors: [2, 2] },
  { anchors: [144] },
  { anchors: [-1] },
  { anchors: null },
  { jump: 501 },
  { jump: 0 },
  { gap: 145 },
  { gap: 0 },
  { levels: 0 },
  { levels: 7 },
  { budget: 13 },
  { budget: -1 },
  { more: 0 },
];
for (const patch of bad) assert.throws(() => parseInput(JSON.stringify({ ...x, ...patch })));
const malformed = [
  "null",
  "{",
  "[]",
  " ".repeat(262145) + s,
  s.replace('"jump":25', '"jump":2.5e1'),
  s.replace('"jump":25', '"jump":25.0'),
  s.replace('"jump":25', '"jump":15,"ju\\u006dp":25'),
];
for (const t of malformed) assert.throws(() => parseInput(t));
assert.deepEqual(parseInput(s), x);
const clean = solve({
  ...x,
  mm: x.mm.map((v, i) => (v === null ? null : v - (i >= 36 && i < 96 ? 25 : 0))),
});
for (const [key, target] of [
  ["trend", 1],
  ["acceleration", 0],
]) {
  assert.equal(clean[key].exact, target + "/1");
  const r = solve(x)[key].profile.at(-1);
  assert(r.low <= target && target <= r.high);
  const flat = solve({ ...x, anchors: x.mm.map((_, i) => i), mm: x.mm.map(() => 100000) })[key];
  assert.equal(flat.profile.at(-1).touch, 0);
  assert.equal(flat.check.at, null);
  assert.equal(solve({ ...x, gap: 144 })[key].profile.at(-1).steps.length, 0);
}
const r = solve(examples.bay);
assert.equal(r.observed, 543);
assert.equal(r.trend.profile[1].touch, null);
assert.equal(r.acceleration.check.at, 273);
assert.equal(r.trend.check.at, 413);
assert.equal(solve(examples.century).observed, 1503);
for (const step of r.acceleration.profile.at(-1).steps) step.mm *= -1;
writeFileSync("dist/damaged.json", JSON.stringify(r) + "\n");
const run = spawnSync(process.execPath, ["cli.mjs", "--verify", "dist/damaged.json"], {
  encoding: "utf8",
});
assert.equal(run.status, 1);
assert.match(run.stderr, /Report differs from replay/);
console.log({
  rejected: bad.length + malformed.length,
  knownSignal: true,
  damagedRejected: run.stderr.trim(),
});
