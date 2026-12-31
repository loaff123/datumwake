# Datum sensitivity of monthly relative sea level

## Question and scope

A survey file may fix the reference level at a few dates without resolving every intervening month. Given bounds on changes, which signs of a fitted coefficient are still possible? And which single additional date would matter most if its offset could be verified as zero?

[PSMSL’s revised local reference](https://psmsl.org/data/obtaining/rlr.php) explains the need for a common reference. Its [trend guidance](https://psmsl.org/products/trends/) covers the risks of unexplained shifts. [NOAA’s trend products](https://tidesandcurrents.noaa.gov/sltrends/sltrends_station.shtml) serve a different purpose. This experiment holds the observation calendar fixed and finds the worst feasible reference histories. It has no access to gauge maintenance logs. The constraints are teaching assumptions and have no inferred frequency or likelihood.

The offline series uses the observed monthly MSL field from NOAA CO-OPS 9414290 in metres relative to the station MSL datum. We select January 1900 through December 2025, convert to integer mm, keep nulls in August–September 2012 and January–July 2024, and discard other fields. The main case begins in 1980. To check a fresh [NOAA response](https://api.tidesandcurrents.noaa.gov/dpapi/prod/) against the snapshot, run the following from the repository root. Upstream revisions may produce a difference. Inspect it before replacing any data.

```sh
mkdir -p dist
curl -qfsSL 'https://api.tidesandcurrents.noaa.gov/dpapi/prod/webapi/product/observedSL.json?station=9414290&details=monthlymeans&units=metric' -o dist/station.json
python3 -B tests/extract.py dist/station.json >dist/data.mjs
cmp site/data.mjs dist/data.mjs
```

The stored extract has SHA-256 `ff7c035ae104a25194d9931b4fd599cbe7aa6a830d1c950b18ef6357d2af1044`. Software is MIT. See LICENSE for data terms. The only direct development packages are Playwright (Apache 2.0) and axe-core (MPL 2.0). The site ships neither. Node and the browser worker use the same dependency-free solver. The browser uses a dedicated worker to keep large fits off the rendering thread. Download replay in Node checks the wire format and recalculates the report. The independent verification uses Python.

## From observations to two linear objectives

Let t count calendar months, q = t². Fit ordinary least squares to available rows with twelve month intercepts. The linear fit includes t. A separate quadratic fit includes both t and q. Remove the month intercepts by subtracting within-calendar-month means from t and q. Scale both residual columns by the LCM of the twelve observed counts and call them X and Q, setting missing entries to zero. Let A = t·X, B = t·Q and C = q·Q. For the vector y of observed levels plus any proposed offsets, the fitted quantities are

- trend in mm/year = 12 X·y / A
- acceleration in mm/year² = 288 (A Q − B X)·y / (A C − B²)

The factors convert monthly slopes and twice the quadratic coefficient to yearly units. These formulas remove seasonal means even with gaps. Each objective has integer weights and one positive denominator. The optimiser uses BigInt for scores and comparisons. The displayed decimals, check bounds and zero thresholds are floating-point approximations.

## Why a finite search gives sharp continuous bounds

Divide the offsets by the step limit J. For any feasible real path z choose one common u uniform in [0,1) and replace each z by floor(z+u). This preserves zeros, the integer level cap and adjacent differences of at most one. A pair of neighbouring segments can merge. No new transition appears and every remaining segment is long enough. Each rounded level has expectation z, so some integer path does at least as well for a linear objective. Conversely every such path is feasible. This argument relies on a common bound and integer cap multiplier.

The zero path is feasible. Reflecting the upper path gives the lower path and scaling either toward zero fills the interval. Each metric may need a different history. If the gain in coefficient per mm of J is G, the first zero crossing requires |base|/G mm with the same multiplier. Return zero for a zero base and null for an immovable nonzero fit.

## Segment search and survey selection

With prefix weight W(t) for slots before t, store the best score for each exact change count j, last level z and prefix length t. Start at zero. A last segment [s,t) adds z times W(t) − W(s), with the difference taken before multiplication. Its predecessor must end at z−1 or z+1. For each level sweep t in order, admitting the split s = t−g when it first becomes legal for minimum span g. Carry the largest predecessor score minus z W(s). For a nonzero level, reset at an anchor and discard splits at or before that anchor. Traceback yields an attaining history. Prefix maxima over j give the at-most budgets.

For a proposed zero month a, its zero segment [s,t) needs s ≤ a and t ≥ max(a+1,s+g). Split the full budget K between the two sides. For each split, P(s) is the best left score including entry into zero. A reversed sweep gives best right scores including the exit, with a free final level in forward time. Empty sides cost zero. Write R(d) for the best right score starting at or after d. For s ≤ a+1−g use the prefix maximum of P(s) plus R(a+1). For later s through a use a sliding maximum of P(s)+R(s+g). A monotone queue handles that window. Maximise over splits, then choose the earliest strictly improving minimum across dates. A missing month can still have independent survey evidence.

For n months and cap multiplier L, each sweep uses O(n(K+1)(2L+1)) arithmetic operations and at most that many stored entries including traceback. The additional combination costs O(n(K+1)). Integer bit costs vary with the calendar. The sensitivity width depends on dates, gaps and constraints. The observed values determine the centre and whether zero is covered.

## Results and attempts to disprove them

With J = 20 mm, K = 4, L = 2, g = 36 months and zero at the last month, the 543 observed monthly values give the following marginal results.

| Estimate | Base | Feasible interval | First J reaching zero | Extra zero survey | Conditional interval |
|---|---:|---:|---:|---|---:|
| Linear, mm/yr | 1.49735 | 0.48360 to 2.51109 | 29.541 mm | June 2014 | 0.65119 to 2.34351 |
| Acceleration, mm/yr² | 0.16066 | −0.05548 to 0.37680 | 14.866 mm | October 2002 | 0.06899 to 0.25232 |

A one-change comparison alone is misleading. With both ends fixed to zero, one change has no effect. Two can form a pulse. On this record the two-change widths are 1.04732 and 0.22057 respectively. Restricting changes to January gives the full trend width and nearly the same acceleration width (0.431966 versus 0.432276). Neither sign conclusion differs on this example.

| Gate | Measurement |
|---|---|
| ≥150 small series, no disagreement | Python 3.12.14, seed 721728. 180 generated and nine explicit, 638,209 histories and 1,524 metric-budget rows. Full integer normal equations with 13 or 14 columns, separate exact refits for both signs. |
| All examples and negative controls | A second month-by-month solver tracks time since the last change. 1,858,530 state visits, 30 rows, no discrepancies. A sign-reversed upper path fails refitting and CLI replay. 29 invalid inputs rejected. Removing the planted 25 mm pulse on [36,96) restores exactly 1 mm/year and zero acceleration. |
| ≥100 additional survey tests | Seed 7219. Re-solve every available candidate on 120 generated inputs, the practice series and the main example. All 7,152 constrained solves agree with the chosen dates and bounds. This tests the survey algorithm against the ordinary solver. |
| ≥200 comparisons | Seed 721701, 210 generated series of 96–360 slots, 3–8 allowed changes. January-only dates narrow 209 trend and 210 acceleration intervals, missing zero inclusion 12 and 1 times. Two changes narrow 188 and 183 respectively. |
| ≥15 stress runs, p95 <3 s, peak RSS <500 MiB | 16 runs of 2,400 slots, 12 changes and cap multiplier 6. Nearest-rank p95 (maximum here) 340 ms. Process peak 223.8 MiB. |
| Subpath and downloads | Chromium 156.0.8078.79, desktop 1280 and emulated mobile 390 and 320 CSS pixels. 30 axe scans, 18 reports replayed, no recorded violations, console errors or failed resources. Includes reload, keyboard, both languages, invalid edits, extreme labels and licence bytes. |

The January comparison uses the same monthly weights, observations, change budget, spacing and anchors. It independently enumerates possible segment pairs on the coarser grid. Both solvers have a 3 s per-case gate on one Node thread. Their median times were 2.42 ms for the full monthly analysis, including paths and survey design, and 0.73 ms for January extrema alone. Wall times vary with cloud load. An earlier run measured 5.95 and 2.15 ms with stress p95 of 1.06 s. Recorded runs used Linux, AMD EPYC 9V74 and Node 24.22.3. The generated records test algorithms and illustrate counterexamples. The counts are not estimates of real station error rates.

See [measurements and all 13 counterexamples](evidence/bench.json), [independent verification](evidence/oracle.json), [survey checks](evidence/anchors.json) and [browser summary](evidence/browser.json). Run the README commands to regenerate results under dist. Any disagreement, false acceptance of the altered report, failed browser check or resource overrun fails the corresponding suite.

## Limits

An offset that drifts, has unequal jump bounds or is known to be nonzero at a tie date needs another model. Survey selection assumes exact zero at one additional month, regardless of cost or availability. Separate coefficients can attain extremes on different paths. Seasonal intercepts cannot remove all ocean variability. Vertical land motion, autocorrelated residuals, selective gaps, nonlinear climate processes and measurement noise are outside the sensitivity calculation. The selected time span matters. No comparison to an official trend as ground truth, physical phone test, screen-reader session or cross-browser claim is made.
