import { solve, design } from "../site/engine.mjs";
import { examples } from "../site/examples.mjs";
import assert from "node:assert/strict";
import os from "node:os";
import { writeFileSync } from "node:fs";
const seed = 721701;
let state = seed;
const rand = (n) => Math.floor(((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32) * n);
function example(i, full = false) {
  const n = full ? 2400 : 96 + rand(265);
  const mm = Array.from({ length: n }, (_, t) => {
    const y = Math.round(0.19 * t + Math.sin((t * Math.PI) / 6) * 50) + rand(161) - 80;
    return t >= 36 && rand(7) === 0 ? null : y;
  });
  const anchors = [];
  if (i % 3 === 0) anchors.push(Math.floor(n * (0.3 + rand(400) / 1000)));
  if (i % 2 === 0) anchors.push(n - 1);
  return {
    start: "1900-01",
    mm,
    anchors,
    jump: 20,
    levels: full ? 6 : 1 + rand(4),
    budget: full ? 12 : 3 + rand(6),
    gap: full ? (i % 3 === 0 ? 1 : 1 + rand(100)) : 3 + rand(22),
  };
}
// Independent dynamic programme. Only January starts are allowed.
// Enumerate all pairs of grid dates as possible next segments. Use the
// same monthly coefficients, minimum spacing and survey constraints.
function january(input, { prefix: W, dot, den }) {
  const { gap: g, budget: k, levels: L, anchors, jump } = input,
    n = input.mm.length;
  const dates = [0];
  for (let i = 1; i < n; i++) if ((Number(input.start.slice(-2)) - 1 + i) % 12 === 0) dates.push(i);
  dates.push(n);
  let states = new Map(),
    gain = 0n;
  for (const t of dates) if (t >= g) states.set(t * (2 * L + 1) + L, 0n);
  for (let j = 1; j <= k; j++) {
    const next = new Map();
    for (const [key, score] of states) {
      const start = Math.floor(key / (2 * L + 1)),
        z = (key % (2 * L + 1)) - L;
      if (start + g > n) continue;
      for (const end of dates) {
        if (end < start + g) continue;
        for (const a of [z - 1, z + 1]) {
          if (Math.abs(a) > L || (a !== 0 && anchors.some((t) => start <= t && t < end))) continue;
          const v = score + BigInt(a) * (W[end] - W[start]),
            index = end * (2 * L + 1) + a + L;
          if (!next.has(index) || next.get(index) < v) next.set(index, v);
          if (end === n && v > gain) gain = v;
        }
      }
    }
    states = next;
  }
  return {
    width: (2 * jump * Number(gain)) / Number(den),
    low: Number(dot - BigInt(jump) * gain) / Number(den),
  };
}
const metrics = ["trend", "acceleration"];
function compare(input) {
  const start = performance.now(),
    r = solve(input),
    middle = performance.now();
  const d = design(input.mm);
  const coarse = metrics.map((key) => january(input, d[key]));
  const end = performance.now();
  const stats = { exactMs: middle - start, januaryMs: end - middle };
  assert(Math.max(stats.exactMs, stats.januaryMs) < 3000);
  for (const [i, key] of metrics.entries()) {
    const profile = r[key].profile,
      p = profile.at(-1);
    const width = (row) => row.high - row.low;
    const whole = width(p),
      annual = coarse[i].width,
      one = width(profile[1]),
      two = width(profile[2]);
    assert(whole + 1e-10 >= Math.max(annual, one, two));
    const check = width(r[key].check);
    stats[key] = {
      whole,
      annual,
      one,
      two,
      check,
      missedZero:
        Math.abs(r[key].base) < whole / 2 - 1e-10 && Math.abs(r[key].base) > annual / 2 + 1e-10,
    };
  }
  return stats;
}
const presets = Object.fromEntries(Object.entries(examples).map(([key, x]) => [key, compare(x)]));
const cases = [],
  failures = [];
for (let i = 0; i < 210; i++) {
  const input = example(i),
    r = compare(input);
  cases.push(r);
  if (metrics.some((k) => r[k].missedZero)) failures.push({ i, input });
}
const summary = {
  seed,
  platform: process.platform,
  node: process.version,
  cpu: os.cpus()[0].model,
  cases: cases.length,
};
for (const key of metrics) {
  const count = (fn) => cases.filter((r) => fn(r[key])).length;
  summary[key] = {
    januaryNarrower: count((x) => x.whole > x.annual + 1e-10),
    oneNarrower: count((x) => x.whole > x.one + 1e-10),
    twoNarrower: count((x) => x.whole > x.two + 1e-10),
    extraCheckHelps: count((x) => x.whole > x.check + 1e-10),
    missedZero: count((x) => x.missedZero),
  };
}
const q = (xs, p) => [...xs].sort((a, b) => a - b)[Math.ceil(xs.length * p) - 1];
for (const key of ["exactMs", "januaryMs"])
  summary[key] = q(
    cases.map((r) => r[key]),
    0.5,
  );
const stress = [];
for (let i = 0; i < 16; i++) {
  const input = example(i, true);
  const start = performance.now();
  const r = solve(input);
  stress.push({
    i,
    gap: input.gap,
    ms: performance.now() - start,
    trend: r.trend.base,
    acceleration: r.acceleration.base,
  });
}
summary.p95Ms = q(
  stress.map((s) => s.ms),
  0.95,
);
summary.peakMiB = process.resourceUsage().maxRSS / 1024;
console.log(JSON.stringify(summary));
console.log(JSON.stringify(presets.bay));
writeFileSync("dist/bench.json", JSON.stringify({ summary, presets, cases, stress, failures }) + "\n");
assert(summary.p95Ms < 3000 && summary.peakMiB < 500);
assert(failures.length);
