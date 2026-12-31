"""Independent integer normal equations and exhaustive signed change histories."""
from bisect import bisect_left
from collections import Counter
from copy import deepcopy
from fractions import Fraction
import json
import math
from pathlib import Path
from random import Random
import subprocess

SEED = 721728
METRICS = ('trend', 'acceleration')
NODE = """
import {solve} from './site/engine.mjs';
import {examples} from './site/examples.mjs';
let raw = '';
process.stdin.setEncoding('utf8');
for await (const part of process.stdin) raw += part;
const cases = JSON.parse(raw);
const preset = Object.keys(examples);
cases.push(...Object.values(examples));
console.log(JSON.stringify({preset, reports:cases.map(solve)}));
"""


def courses():
    rng = Random(SEED)
    for i in range(180):
        n = rng.randint(36, 50)
        budget = rng.choice([2, 3, 3, 4])
        # Keep exhaustive traversal small even with four changes.
        gap = rng.randint({2: 1, 3: 2, 4: n//6}[budget], n//(budget+1))
        mm = [rng.randint(-3000, 3000) for _ in range(n)]
        for m in range(12):
            slots = list(range(m, n, 12))
            count = rng.randint(int(m == 0), len(slots)-2)
            for t in rng.sample(slots, count):
                mm[t] = None
        anchors = rng.sample(range(n), rng.randint(1, 4))
        if i % 3 == 0:
            anchors.append(n-1)
        yield dict(start='1950-%02d' % rng.randint(1, 12), mm=mm, gap=gap,
                   budget=budget, levels=rng.randint(1, 6), jump=rng.randint(1, 500),
                   anchors=sorted(set(anchors)) if i < 160 else [])

    standard = dict(start='2000-05', mm=[t*t-200*t for t in range(36)],
                    gap=3, budget=3, levels=2, jump=50, anchors=[])
    yield standard
    yield dict(standard, mm=[t % 12 for t in range(36)], anchors=[35])
    yield dict(standard, mm=[(-1)**t*100000 for t in range(36)], gap=1,
               jump=500, budget=2, levels=1)
    yield dict(standard, budget=12, gap=36)
    yield dict(standard, budget=0, gap=1)
    yield dict(standard, gap=18, anchors=[17])
    yield dict(standard, gap=18, anchors=[18])
    yield dict(standard, gap=1, anchors=list(range(36)))
    yield dict(standard, gap=6, anchors=[5, 12, 23, 30, 35],
               mm=[None if 12 <= i < 24 else i for i in range(36)])


def normal_equations(gram, rhs):
    """Solve a full-rank integer system by fraction-free elimination."""
    rows = [a+[b] for a, b in zip(gram, rhs, strict=True)]
    divisor = 1
    n = len(rows)
    # Positive definite Gram matrices have positive leading principal minors.
    for i, pivot in enumerate(rows):
        assert pivot[i] > 0
        for r in rows[i+1:]:
            for j in range(i+1, n+1):
                value = r[j]*pivot[i] - pivot[j]*r[i]
                quotient, remainder = divmod(value, divisor)
                assert not remainder
                r[j] = quotient
        divisor = pivot[i]
    result = [Fraction(0)]*n
    for i in reversed(range(n)):
        result[i] = (Fraction(rows[i][-1]) -
                     sum(rows[i][j]*result[j] for j in range(i+1, n)))/rows[i][i]
    return result


class Fit:
    """Twelve explicit calendar intercepts plus one or two time columns."""
    def __init__(self, data, metric):
        self.mm = data['mm']
        quadratic = metric == 'acceleration'
        self.factor = 288 if quadratic else 12
        month = int(data['start'][5:])-1
        self.rows = {}
        size = 13 + int(quadratic)
        self.gram = [[0]*size for _ in range(size)]
        for t, value in enumerate(self.mm):
            if value is None:
                continue
            row = {(t+month) % 12: 1, 12: t}
            if quadratic:
                row[13] = t*t
            self.rows[t] = row
            for i, x in row.items():
                for j, y in row.items():
                    self.gram[i][j] += x*y
        self.base = self.fit([0]*len(self.mm))

    def fit(self, correction):
        # Solve the primal regression again for every returned witness.
        rhs = [0]*len(self.gram)
        for t, row in self.rows.items():
            for j, x in row.items():
                rhs[j] += x*(self.mm[t]+correction[t])
        return self.factor*normal_equations(self.gram, rhs)[-1]

    def integrated_weights(self, jump):
        # Solve the dual system once for fast exhaustive scoring.
        u = normal_equations(self.gram, [0]*(len(self.gram)-1)+[self.factor*jump])
        den = math.lcm(*(a.denominator for a in u))
        coeff = [int(a*den) for a in u]
        prefix = [0]
        for t in range(len(self.mm)):
            weight = sum(x*coeff[j] for j, x in self.rows.get(t, {}).items())
            prefix.append(prefix[-1]+weight)
        assert prefix[-1] == 0
        return prefix, den


def enumerate_paths(data, fits):
    """Traverse every legal integer history, accumulating complete segment sums."""
    n, k, limit, gap = (len(data['mm']), data['budget'], data['levels'], data['gap'])
    anchors = data['anchors']
    (a, da), (b, db) = (fit.integrated_weights(data['jump']) for fit in fits)
    histories = 0
    low = [[0, 0] for _ in range(k+1)]
    high = [[0, 0] for _ in range(k+1)]

    def visit(start, level, used, x, y):
        nonlocal histories
        idx = bisect_left(anchors, start)
        # A new segment may start on the anchor itself.
        stop = anchors[idx] if level and idx < len(anchors) else n
        if stop == n:
            histories += 1
            result = (x+level*(a[n]-a[start]), y+level*(b[n]-b[start]))
            for j, val in enumerate(result):
                low[used][j] = min(low[used][j], val)
                high[used][j] = max(high[used][j], val)
        if used == k:
            return
        for end in range(start+gap, min(stop, n-gap)+1):
            u, v = x+level*(a[end]-a[start]), y+level*(b[end]-b[start])
            if level < limit:
                visit(end, level+1, used+1, u, v)
            if level > -limit:
                visit(end, level-1, used+1, u, v)

    visit(0, 0, 0, 0, 0)
    gains = [[], []]
    for j, denominator in enumerate([da, db]):
        for i in range(k+1):
            best = max(r[j] for r in high[:i+1])
            assert best == -min(r[j] for r in low[:i+1])
            gains[j].append(Fraction(best, denominator))
    return histories, gains


def calendar_solver(data, fits):
    """Advance month by month on the full presets, including missing slots.

    State identifiers store used changes, level and elapsed segment length.
    Each state carries two independent maxima, never a joint estimate.
    """
    (a, da), (b, db) = (fit.integrated_weights(data['jump']) for fit in fits)
    k, limit, gap = data['budget'], data['levels'], data['gap']
    states = {(0, 0, 0): (0, 0)}
    visits = 0
    for t in range(len(data['mm'])):
        visits += len(states)
        locked = t in data['anchors']
        ax, by = a[t+1]-a[t], b[t+1]-b[t]
        dest = {}
        for (moves, level, age), (x, y) in states.items():
            options = (0, 1, -1) if moves < k and age == gap else (0,)
            for change in options:
                z = level + change
                if abs(z) > limit or (locked and z):
                    continue
                key = moves+abs(change), z, 1 if change else min(gap, age+1)
                px, py = x+z*ax, y+z*by
                if key in dest:
                    u, v = dest[key]
                    px, py = max(px, u), max(py, v)
                dest[key] = px, py
        states = dest
    gains = [[], []]
    for i in range(k+1):
        eligible = [v for (moves, _, age), v in states.items() if age == gap and moves <= i]
        for j, den in enumerate((da, db)):
            gains[j].append(Fraction(max(row[j] for row in eligible), den))
    return visits, gains


def close(value, rational):
    assert type(value) in (int, float) and math.isclose(value, rational, rel_tol=1e-12,
                                                       abs_tol=1e-14), (value, rational)


def verify(data, fit, row, budget, gain=None):
    assert row['budget'] == budget
    steps = row['steps']
    assert len(steps) <= budget
    correction = []
    prev, offset = 0, 0
    for step in steps:
        t, new = step['at'], step['mm']
        assert type(t) is int and type(new) is int
        assert t-prev >= data['gap'] and t < len(data['mm'])
        assert abs(new-offset) == data['jump']
        assert abs(new) <= data['jump']*data['levels']
        correction.extend([offset]*(t-prev))
        prev, offset = t, new
    assert len(data['mm'])-prev >= data['gap']
    correction.extend([offset]*(len(data['mm'])-prev))
    assert all(correction[t] == 0 for t in data['anchors'])
    lower = fit.fit([-x for x in correction])
    upper = fit.fit(correction)
    assert lower+upper == 2*fit.base and lower <= upper
    if gain is not None:
        assert upper-fit.base == gain, (upper-fit.base, gain)
    assert Fraction(row['lowExact']) == lower
    assert Fraction(row['highExact']) == upper
    close(row['low'], lower)
    close(row['high'], upper)
    if not fit.base:
        close(row['touch'], 0)
    elif upper == lower:
        assert row['touch'] is None
    else:
        close(row['touch'], abs(fit.base)*data['jump']/(upper-fit.base))
    return upper


def main():
    inputs = list(courses())
    completed = subprocess.run(['node', '--input-type=module', '-e', NODE],
                               input=json.dumps(inputs), text=True, stdout=subprocess.PIPE,
                               cwd=Path(__file__).resolve().parents[1], check=True)
    result = json.loads(completed.stdout)
    reports, presets = result['reports'], result['preset']
    assert len(reports) == len(inputs)+len(presets)
    assert set(presets) == {'bay','century','synthetic'}
    counts = Counter()
    corrupted = False
    for i, report in enumerate(reports):
        data = report['input']
        try:
            assert report['observed'] == sum(x is not None for x in data['mm'])
            fits = [Fit(data, metric) for metric in METRICS]
            small = i < len(inputs)
            if small:
                assert data == inputs[i]
                paths, gains = enumerate_paths(data, fits)
                counts['histories'] += paths
            else:
                visits, gains = calendar_solver(data, fits)
                counts['presetStates'] += visits
            for j, (metric, fit) in enumerate(zip(METRICS, fits, strict=True)):
                series = report[metric]
                assert Fraction(series['exact']) == fit.base
                close(series['base'], fit.base)
                assert len(series['profile']) == data['budget']+1
                previous = fit.base
                for k, row in enumerate(series['profile']):
                    gain = gains[j][k]
                    upper = verify(data, fit, row, k, gain)
                    assert upper >= previous
                    previous = upper
                    counts['exhaustiveProfiles' if small else 'presetProfiles'] += 1
                    if not corrupted and upper > fit.base:
                        # Keep a legal history, but associate it with the wrong extreme.
                        damaged = deepcopy(row)
                        for step in damaged['steps']:
                            step['mm'] *= -1
                        try:
                            verify(data, fit, damaged, k)
                        except AssertionError:
                            corrupted = True
                        else:
                            raise AssertionError('accepted a sign-reversed high witness')
        except Exception as exc:
            raise AssertionError(f'Case {i} {json.dumps(data)}') from exc
    assert corrupted
    print(json.dumps(dict(seed=SEED, generated=180, explicit=len(inputs)-180,
                          presets=presets, **counts, rejectedSignFlip=True, mismatches=0)))


if __name__ == '__main__':
    main()
