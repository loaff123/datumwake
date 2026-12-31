# Datumwake

[Open the explorer · 在线体验](https://loaff123.github.io/datumwake/)

Four hypothetical changes of up to 20 mm can reverse the fitted acceleration of San Francisco’s 1980–2025 monthly sea levels under the assumptions below. The linear trend stays positive. Datumwake computes both limits, shows the changes that attain them and asks which additional survey record could narrow the range most.

Use this before interpreting a coefficient when historical gauge reference levels are uncertain. The scenarios do **not** establish any error at this station. The ranges describe sensitivity to the chosen assumptions. They carry no probability or confidence level.

## Try the record

Run `node cli.mjs` with Node 22.18+ for the full offline report. No runtime packages. To use the English or Simplified Chinese interface, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory site` and open [the local page](http://127.0.0.1:8000/). Use HTTP for the module worker.

1. Start with 543 observed months and nine gaps. Assume zero offset initially and at the end, at most four changes, 36 months or more per segment and a cumulative offset within ±40 mm.
2. Choose **Acceleration** and **Lower path**. The original estimate is +0.16066 mm/yr². Even the worst two changes leave +0.05037 mm/yr². Four can take it to −0.05548 mm/yr². Select a change date or use the month slider with arrow keys.
3. Select **Test this anchor**. If independent records establish zero offset in October 2002, the four-change range becomes +0.06899 to +0.25232 mm/yr². The date identifies a useful check under this assumption. It does not locate a break.

The chart adds hypothetical offsets to observations. Selecting a budget row previews a path. The survey suggestion always uses the full applied budget. Saving includes both profiles and all applied inputs, so treat downloads as sensitive if you used private measurements. Calculations stay in the browser.

## Bring another series

```sh
node cli.mjs --example bay > input.json
node cli.mjs input.json > report.json
node cli.mjs --verify report.json
# Verified
```

Replace `bay` with `century` for 1900–2025 or `synthetic` for a known 25 mm displacement. Paste an input object into the page or edit the file. Keep the seven keys, with integer number tokens and no duplicates. Use UTF-8 up to 256 KiB.

| Field | Meaning |
|---|---|
| start | First month YYYY-MM. All dates must fall in years 1000–9999. |
| mm | 36–2400 consecutive monthly slots. Use integer millimetres within ±100000 or null. Observe each calendar month at least twice and retain full rank. |
| jump | Maximum absolute change in mm, 1–500. Offsets can vary continuously within these limits at changes. |
| budget | Maximum number of changes, 0–12. |
| gap | Minimum length in months of every constant segment, 1 through record length, including both ends. Gaps in observations count. |
| levels | Absolute offset cap as a multiple of jump, 1–6. |
| anchors | Strictly increasing zero-based indices requiring zero offset. An empty array is allowed. The initial offset is always zero. |

Each row lists the upper path as pairs of first affected index and **new total offset**. Negate these offsets for the lower path. Each metric is optimised separately. Exact fractions accompany rounded coefficients. Replay expects the original report field order and number spelling, ignoring whitespace between tokens. Replay checks consistency, not provenance.

## Reproduce

Run `sh tests/run.sh` with Node and Python 3.11+ (standard library, assertions enabled). For the full benchmark and three Chromium viewports use the locked development packages and a system Chromium.

```sh
npm ci --ignore-scripts --no-audit --no-fund
CHROMIUM=/usr/bin/chromium BENCH=1 BROWSER=1 sh tests/run.sh
```

[Technical report](REPORT.md) · [Inputs](evidence/input.json) · [Expected output](evidence/report.json) · [MIT licence and NOAA data notice](LICENSE)

## 简体中文

按默认假设，旧金山 1980–2025 年相对海平面的线性趋势保持为正，二次拟合的加速度却可能改变符号。Datumwake 给出每个指标的可达范围、对应的基准偏移路径，以及最值得优先核查的月份。它不能证明潮位站发生过偏移，结果也不是置信区间。

使用 Node 22.18 以上版本运行 `node cli.mjs` 即可离线分析。网页可用上文的 Python 命令启动，访问本机 8000 端口，选择“简体中文”。切换到“加速度”和“下界路径”，逐行比较允许的变化次数。默认首尾偏移为零，每段至少持续 36 个月，每次最多改变 20 毫米，累计偏移绝对值不超过 40 毫米。允许两次变化时下界为正，允许四次时下界为负。点“试加此锚点”可验证假设。如果独立资料确认 2002 年 10 月的偏移为零，四次变化的加速度下界就回到正值。

按上面的命令导出、修改和验证 JSON。用 null 保留缺测月份，按整数毫米输入观测值。锚点从 0 开始计数。报告列出上界路径每次变化后的累计偏移，取相反数可得到下界路径。两个指标分别优化，不能直接把两个极值拼成同一条历史。网页在浏览器内计算，下载的报告含完整输入。

运行 `sh tests/run.sh` 复核精确回归、枚举和锚点选择。完整测试还需锁定的开发依赖与 Chromium。详见[技术报告](REPORT.md)和[数据来源与许可](LICENSE)。分析未估计地面运动、海洋变率和相关噪声的影响，不用于预测。
