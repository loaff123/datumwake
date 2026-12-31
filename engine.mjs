function requireThat(ok, msg) {
  if (!ok) throw Error(msg);
}
const int = (x, l, h) => Number.isInteger(x) && l <= x && x <= h;
export function validate(x) {
  requireThat(
    x &&
      typeof x === "object" &&
      Object.keys(x).sort().join("|") === "anchors|budget|gap|jump|levels|mm|start" &&
      Object.keys(x).length === 7,
    "Expected start, mm, jump, budget, gap, levels and anchors",
  );
  const { start, mm, jump, budget, gap, levels, anchors } = x;
  requireThat(Array.isArray(mm) && int(mm.length, 36, 2400), "Use 36 to 2400 monthly slots");
  const n = mm.length;
  requireThat(
    typeof start === "string" &&
      /^[1-9]\d{3}-(0[1-9]|1[012])$/.test(start) &&
      Number(start.slice(0, 4)) * 12 + Number(start.slice(5)) + n - 1 <= 120000,
    "Use YYYY-MM, within years 1000 to 9999",
  );
  requireThat(
    int(jump, 1, 500) && int(levels, 1, 6) && int(budget, 0, 12) && int(gap, 1, n),
    "Invalid jump, levels, budget or minimum segment length",
  );
  requireThat(Array.isArray(anchors) && anchors.length <= n, "Expected an array of month indices");
  for (let i = 0; i < anchors.length; i++)
    requireThat(
      int(anchors[i], 0, n - 1) && (!i || anchors[i] > anchors[i - 1]),
      "Anchor indices must increase strictly and lie in the record",
    );
  const counts = Array(12).fill(0);
  for (let i = 0; i < n; i++)
    if (mm[i] !== null) {
      requireThat(
        int(mm[i], -100000, 100000),
        "Expected an integer millimetre value or null at index " + i,
      );
      counts[i % 12]++;
    }
  requireThat(Math.min(...counts) >= 2, "Observe each calendar month at least twice");
  return x;
}
export function decode(text) {
  requireThat(
    typeof text === "string" && text.length <= 262144 && new TextEncoder().encode(text).length <= 262144,
    "File exceeds 256 KiB",
  );
  const token = /"(?:[^"\\]|\\.)*"/g;
  requireThat(!/[.eE]/.test(text.replace(token, "")), "Use integer tokens without exponents");
  const data = JSON.parse(text);
  requireThat(
    text.match(token)?.length === JSON.stringify(data).match(token)?.length,
    "Duplicate fields are not allowed",
  );
  return data;
}
export const parseInput = (text) => validate(decode(text));

const abs = (x) => (x < 0n ? -x : x);
function gcd(a, b) {
  a = abs(a);
  b = abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
function exact(a, b) {
  const g = gcd(a, b);
  return a / g + "/" + b / g;
}
const ratio = (a, b) => Number(a) / Number(b);

// Remove calendar-month fixed effects by within-month centring.
// X and Q carry a common integer scale L. A,B,C are L times the
// within-group sums of squares and cross products, not L squared.
export function design(mm) {
  const bins = Array.from({ length: 12 }, () => ({ n: 0n, x: 0n, q: 0n }));
  let observed = 0;
  for (let i = 0; i < mm.length; i++)
    if (mm[i] !== null) {
      const b = bins[i % 12];
      b.n++;
      b.x += BigInt(i);
      b.q += BigInt(i * i);
      observed++;
    }
  const L = bins.reduce((l, b) => (l / gcd(l, b.n)) * b.n, 1n);
  const X = [],
    Q = [];
  let A = 0n,
    B = 0n,
    C = 0n;
  for (let i = 0; i < mm.length; i++) {
    const b = bins[i % 12],
      t = BigInt(i);
    const x = mm[i] === null ? 0n : L * t - b.x * (L / b.n);
    const q = mm[i] === null ? 0n : L * t * t - b.q * (L / b.n);
    X.push(x);
    Q.push(q);
    A += t * x;
    B += t * q;
    C += t * t * q;
  }
  const det = A * C - B * B;
  requireThat(A > 0n && det > 0n, "Insufficient independent observations for a quadratic fit");
  function form(weights, den) {
    const g = weights.reduce(gcd, den);
    const w = weights.map((x) => x / g);
    let dot = 0n;
    const prefix = [0n];
    for (let i = 0; i < mm.length; i++) {
      dot += BigInt(mm[i] ?? 0) * w[i];
      prefix.push(prefix[i] + w[i]);
    }
    return { prefix, dot, den: den / g };
  }
  return {
    observed,
    trend: form(
      X.map((x) => 12n * x),
      A,
    ),
    acceleration: form(
      Q.map((q, i) => 288n * (A * q - B * X[i])),
      det,
    ),
  };
}

// The optimum for continuous shifts can be attained at integer levels
// after dividing by the jump bound. For each exact change count and end
// level, scan possible segment ends while keeping the best earlier split.
function sweep(input, { prefix: W, dot, den }, reverse = false) {
  const { gap: g, levels: L, budget, jump, anchors } = input;
  const n = W.length - 1,
    stride = n + 1,
    width = (2 * L + 1) * stride;
  const anchor = new Uint8Array(n);
  for (const a of anchors) anchor[reverse ? n - 1 - a : a] = 1;
  if (reverse) W = W.map((_, i) => W[n] - W[n - i]);
  const entries = [new Array(n + 1)];
  entries[0][0] = 0n;
  const links = [null];
  let prev = new Array(width);
  // The actual record may finish on any level. Starting the reversed
  // problem from zero only would silently impose an extra endpoint tie.
  const first = anchor.indexOf(1);
  for (let t = g; t <= n; t++) {
    prev[L * stride + t] = 0n;
    if (reverse && (first < 0 || t <= first))
      for (let z = -L; z <= L; z++) prev[(L + z) * stride + t] = BigInt(z) * W[t];
  }
  let gain = 0n,
    steps = [];
  const profile = [];
  function add(k) {
    const d = BigInt(jump) * gain;
    profile.push({
      budget: k,
      low: ratio(dot - d, den),
      high: ratio(dot + d, den),
      lowExact: exact(dot - d, den),
      highExact: exact(dot + d, den),
      steps,
      touch: dot === 0n ? 0 : gain === 0n ? null : ratio(abs(dot), gain),
    });
  }
  add(0);
  for (let j = 1; j <= budget; j++) {
    if ((j + 1) * g > n) {
      add(j);
      continue;
    }
    // entries[j][s] ends just before a zero segment starting at s.
    // The transition into that segment counts against j. Index zero
    // represents an empty prefix, without a transition.
    const row = entries[j - 1].slice();
    for (let s = g; s <= n - g; s++) {
      const a = prev[(L - 1) * stride + s],
        b = prev[(L + 1) * stride + s];
      if (a !== undefined && (row[s] === undefined || a > row[s])) row[s] = a;
      if (b !== undefined && (row[s] === undefined || b > row[s])) row[s] = b;
    }
    entries.push(row);
    if (reverse && j === Math.min(budget, Math.floor(n / g) - 1)) break;
    const cur = new Array(width),
      link = new Int32Array(width);
    links.push(link);
    const bound = reverse ? L : Math.min(L, j);
    for (let z = -bound; z <= bound; z++) {
      if (!reverse && (z + j) % 2 !== 0) continue;
      const offset = (z + L) * stride,
        level = BigInt(z);
      let best,
        code = 0,
        afterAnchor = 0;
      // A nonzero final segment may start only after the last anchor.
      for (let t = 1; t <= n; t++) {
        if (z !== 0 && anchor[t - 1]) {
          best = undefined;
          afterAnchor = t;
        }
        const s = t - g;
        if (s >= j * g && s >= afterAnchor) {
          const left = z > -L ? prev[offset - stride + s] : undefined;
          const right = z < L ? prev[offset + stride + s] : undefined;
          if (left !== undefined || right !== undefined) {
            const fromLeft = right === undefined || (left !== undefined && left >= right);
            const option = (fromLeft ? left : right) - level * W[s];
            if (best === undefined || option > best) {
              best = option;
              code = fromLeft ? s : -s;
            }
          }
        }
        if (best !== undefined) {
          cur[offset + t] = best + level * W[t];
          link[offset + t] = code;
        }
      }
      const score = cur[offset + n];
      if (!reverse && score !== undefined && score > gain) {
        gain = score;
        const path = [];
        let k = z,
          t = n;
        for (let h = j; h > 0; h--) {
          const c = links[h][(k + L) * stride + t];
          requireThat(c !== 0, "Invalid trace");
          t = Math.abs(c);
          path.push({ at: t, mm: k * jump });
          k += c > 0 ? -1 : 1;
        }
        steps = path.reverse();
      }
    }
    prev = cur;
    add(j);
  }
  return { gain, entries, profile };
}

// Force a proposed survey month a inside a zero segment [s,t).
// Let P[s] end immediately before entry, and R[t] be the best suffix
// starting at t OR LATER. Split the jump budget between the two sides.
// For s<=a+1-g use a running prefix maximum and R[a+1]. Otherwise
// keep the sliding maximum of P[s]+R[s+g] for a+1-g<s<=a.
function bestCheck(P, Q, n, g, original) {
  const K = P.length - 1;
  const values = Array(n).fill(0n);
  for (let j = 0; j <= K; j++) {
    const row = P[j],
      tail = Q[K - j];
    const R = new Array(n + 1);
    R[n] = 0n;
    for (let t = n - 1; t >= 0; t--) {
      const v = tail[n - t];
      R[t] = v !== undefined && v > R[t + 1] ? v : R[t + 1];
    }
    const queue = [];
    let head = 0,
      old = 0n;
    for (let a = 0; a < n; a++) {
      const split = a + 1 - g;
      if (split >= 0) {
        if (row[split] !== undefined && row[split] > old) old = row[split];
        const candidate = old + R[a + 1];
        if (candidate > values[a]) values[a] = candidate;
      }
      while (head < queue.length && queue[head].s <= split) head++;
      if (g > 1 && a + g <= n && row[a] !== undefined) {
        const v = row[a] + R[a + g];
        while (queue.length > head && queue.at(-1).v <= v) queue.pop();
        queue.push({ s: a, v });
      }
      if (head < queue.length && queue[head].v > values[a]) values[a] = queue[head].v;
    }
  }
  let at = null,
    best = original;
  for (let i = 0; i < n; i++) {
    requireThat(values[i] <= original, "Unexpected anchor gain");
    if (values[i] < best) {
      at = i;
      best = values[i];
    }
  }
  return { at, best };
}

function envelope(input, form) {
  const { dot, den } = form;
  const { gain, entries, profile } = sweep(input, form);
  const { at, best } =
    gain === 0n
      ? { at: null, best: 0n }
      : bestCheck(entries, sweep(input, form, true).entries, input.mm.length, input.gap, gain);
  const delta = best * BigInt(input.jump);
  const check = { at, low: ratio(dot - delta, den), high: ratio(dot + delta, den) };
  return { base: ratio(dot, den), exact: exact(dot, den), profile, check };
}
export function solve(input) {
  validate(input);
  const { observed, trend, acceleration } = design(input.mm);
  return { input, observed, trend: envelope(input, trend), acceleration: envelope(input, acceleration) };
}
