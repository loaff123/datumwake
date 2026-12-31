"""Convert a local NOAA API response to the reproducible offline series."""
from decimal import Decimal
import json
import sys
from pathlib import Path

r = json.loads(Path(sys.argv[1]).read_text(encoding='utf8'), parse_float=Decimal)
if (r['stationID'], r['datum'], r['units']) != ('9414290','MSL','meters'):
    raise ValueError('Unexpected station, datum or units')
obs = {}
for row in r['data']:
    y, m, z = row['year'], row['month'], row['msl']
    if not 1900 <= y <= 2025:
        continue
    if not 1 <= m <= 12 or (y,m) in obs:
        raise ValueError('Invalid month or duplicate')
    if z is not None and z*1000 % 1:
        raise ValueError('Submillimetre data need review')
    obs[y,m] = None if z is None else int(z*1000)
if len(obs) != 126*12:
    raise ValueError('Expected one record per slot, including nulls')
print('// NOAA CO-OPS 9414290, monthly MSL in mm. See LICENSE and tests/extract.py.')
print('export const data = [')
for year in range(1900,2026):
    print('  '+', '.join(json.dumps(obs[year,m]) for m in range(1,13))+', // '+str(year))
print('];')
