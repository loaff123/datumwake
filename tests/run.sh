set -eu
mkdir -p dist
node cli.mjs --example bay >dist/input.json
cmp dist/input.json evidence/input.json
node cli.mjs >dist/default.json
node cli.mjs dist/input.json >dist/report.json
cmp dist/report.json dist/default.json
cmp dist/report.json evidence/report.json
node cli.mjs --verify dist/report.json
node tests/core.mjs
node tests/anchors.mjs >dist/anchors.json
cat dist/anchors.json
python3 -B tests/oracle.py >dist/oracle.json
cat dist/oracle.json
if [ "${BENCH:-0}" = 1 ]; then node tests/bench.mjs; fi
if [ "${BROWSER:-0}" = 1 ]; then node tests/browser.mjs; fi
