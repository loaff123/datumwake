import { parseInput } from "./engine.mjs";
import { examples } from "./examples.mjs";

const $ = (id) => document.getElementById(id);
const put = (id, s) => {
  $(id).textContent = s;
};
const dictionary = {
  title: ["How stable is the sea level trend?", "海平面趋势有多稳健？"],
  subtitle: [
    "Test how hypothetical changes to a gauge’s reference level affect a fitted trend or acceleration.",
    "模拟潮位站基准面偏移，观察拟合趋势或加速度的变化。",
  ],
  record: ["Monthly record", "月均水位序列"],
  bay: ["San Francisco · 1980–2025", "旧金山 · 1980–2025"],
  century: ["San Francisco · 1900–2025", "旧金山 · 1900–2025"],
  synthetic: ["Practice · Missing months", "练习 · 月份缺测"],
  custom: ["Custom record", "自定义序列"],
  download: ["Save report", "保存报告"],
  metric: ["Coefficient to test", "分析指标"],
  side: ["Path to display", "展示路径"],
  trend: ["Linear trend", "线性趋势"],
  acceleration: ["Acceleration", "加速度"],
  low: ["Lower path", "下界路径"],
  high: ["Upper path", "上界路径"],
  level: ["Monthly mean sea level · mm", "月均海平面 · 毫米"],
  input: ["Input", "原始值"],
  modified: ["With offset", "偏移后"],
  anchor: ["Zero anchor", "零偏移锚点"],
  correction: ["Hypothetical offset · mm", "假设偏移 · 毫米"],
  inspect: ["Inspect", "查看月份"],
  noaa: [
    "NOAA CO-OPS · San Francisco 9414290. Relative to the station’s mean sea level datum. Offsets are hypothetical.",
    "NOAA CO-OPS · 旧金山 9414290 站。相对于本站平均海平面基准，偏移为假设值。",
  ],
  generated: [
    "Synthetic monthly levels with gaps for practice.",
    "带有缺测月份的模拟月均水位，仅供练习。",
  ],
  imported: [
    "User-supplied monthly levels. Check the units and reference level.",
    "用户提供的月均水位，请检查单位和基准面。",
  ],
  original: ["Original fit", "原始拟合"],
  minimum: ["Lower limit", "下界"],
  maximum: ["Upper limit", "上界"],
  touch: ["Step size needed to reach zero", "达到零值所需的单次偏移上限"],
  limits: ["Offset assumptions", "偏移假设"],
  jump: ["Max step (mm)", "单次上限（毫米）"],
  budget: ["Max changes", "最多变化次数"],
  gap: ["Min span (months)", "最短区间（月）"],
  levels: ["Level cap (× step)", "累计上限倍数"],
  anchors: ["Zero anchors", "零偏移锚点"],
  anchorHint: [
    "Month indices from 0, separated by commas. The offset always starts at zero.",
    "从 0 开始的月份编号，用英文逗号分隔。初始偏移始终为零。",
  ],
  apply: ["Recalculate", "重新计算"],
  profile: ["How the range widens", "允许变化次数与区间"],
  steps: ["Offset changes", "偏移变化"],
  atMost: ["Max changes", "最多变化次数"],
  caution: [
    "These ranges test assumptions. They are neither confidence intervals nor evidence of gauge errors.",
    "区间仅反映所设假设的影响，不能解释为置信区间，也不说明仪器存在误差。",
  ],
  guide: ["How to read this test", "如何解读结果"],
  g1: [
    "The linear fit and the separate quadratic fit each give every calendar month its own baseline. Acceleration is twice the coefficient of squared time in years. Missing values are excluded from the fit. Calendar gaps still count towards the minimum span.",
    "线性与二次模型分别拟合，每个日历月各有独立截距。加速度为按年计算的二次项系数的两倍。拟合时忽略缺测值，但缺测月份计入区间长度。",
  ],
  g2: [
    "The hypothetical offset is added to every available monthly level. It stays constant for at least the minimum span, including at the beginning and end. The absolute offset cannot exceed the step limit times the level cap. It must equal zero at each anchor. A survey can constrain an offset even in a month without an observation. Each metric has its own extreme paths.",
    "假设偏移叠加到有数据的月均水位上。每段偏移持续时间至少达到最短区间，首尾两段也不例外。累计偏移绝对值不能超过单次上限与累计上限倍数的乘积。每个锚点的偏移必须为零。即使当月缺测，也可用独立测量资料约束基准。两个指标分别求极值，路径可能不同。",
  ],
  g3: [
    "The two paths show feasible offsets that produce the lowest and highest fitted coefficient for the selected change budget. Other paths may give the same extremes. The step size needed to reach zero allows real values beyond the input range and keeps the level multiplier fixed.",
    "两条路径分别给出当前变化次数限制下使所选指标达到最低与最高值的一种可行方案，最优方案可能不唯一。达到零值所需的单次上限可以是超出输入范围的实数，计算时保持累计上限倍数不变。",
  ],
  g4: [
    "These are relative sea levels. Local land motion and ocean variability can affect the fit. The test does not identify a cause, correct historical observations or forecast future levels.",
    "这里分析的是相对海平面。陆地运动及海洋变化都可能影响拟合。此分析不能识别成因、校正历史记录或预测未来水位。",
  ],
  editor: ["Import or edit monthly data", "导入或编辑月均数据"],
  schema: [
    "Use a JSON object up to 256 KiB. Set start to YYYY-MM and mm to 36–2,400 consecutive slots of whole millimetres from −100000 to 100000, or null for a gap. Include at least two observations per calendar month and enough variation in dates to fit the quadratic. Use years 1000–9999.",
    "使用不超过 256 KiB 的 JSON 对象。start 为 YYYY-MM，年份范围为 1000–9999。mm 应包含连续 36 至 2400 个月的水位，以整数毫米表示，范围为 −100000 到 100000，缺测填 null。每个日历月至少两个观测值，日期分布须支持二次模型拟合。",
  ],
  schema2: [
    "Use integers without exponents. Set jump to 1–500 mm, budget to 0–12, gap to 1 through the record length and levels to 1–6. Sort anchors in increasing order without duplicates. Applying assumptions or changing records replaces drafts. Reports include all applied inputs and both full profiles.",
    "使用无指数形式的整数。jump 为 1 至 500 毫米，budget 为 0 至 12，gap 为 1 至总月份数，levels 为 1 至 6。anchors 按编号严格递增排列。应用假设或切换记录会覆盖草稿。报告含所有已应用的输入和两个指标的完整区间。",
  ],
  json: ["Input JSON", "输入 JSON"],
  load: ["Load JSON", "载入 JSON"],
  reset: ["Restore current inputs", "恢复当前输入"],
  privacy: ["Calculations stay in this browser.", "仅在浏览器中计算。"],
  license: ["Licence & data credits", "许可与数据来源"],
  busy: ["Finding extreme paths…", "正在计算极值路径…"],
  failed: [
    "Unable to start calculation. Use an HTTP server and reload.",
    "计算启动失败，请通过 HTTP 加载本页后重试。",
  ],
};
let zh = false,
  report = null,
  worker,
  origin = "bay",
  source = "noaa",
  metric = "trend",
  side = "high",
  k = 0,
  view,
  busy = false;
const pick = (en, cn) => (zh ? cn : en);
const tr = (key) => dictionary[key][+zh];
const signed = (x) => (x > 0 ? "+" + x : String(x));
const format = (x) => {
  if (x === 0) return "0";
  if (Math.abs(x) < 0.0001 || Math.abs(x) >= 10000) return x.toExponential(3);
  return String(Number(x.toPrecision(5)));
};
const unit = () => (metric === "trend" ? pick("mm/yr", "毫米/年") : pick("mm/yr²", "毫米/年²"));
function month(i) {
  const [year, m] = report.input.start.split("-").map(Number);
  return year + Math.floor((m - 1 + i) / 12) + "-" + String(((m - 1 + i) % 12) + 1).padStart(2, "0");
}
function translate() {
  document.documentElement.lang = zh ? "zh-Hans" : "en";
  $("language").lang = zh ? "en" : "zh-Hans";
  put("language", zh ? "English" : "简体中文");
  for (const el of document.querySelectorAll("[data-i]")) el.textContent = tr(el.dataset.i);
  for (const el of document.querySelectorAll("[data-label]"))
    el.setAttribute("aria-label", tr(el.dataset.label));
  if (busy) put("status", tr("busy"));
}

function draw() {
  const { mm, anchors, jump } = report.input;
  const n = mm.length;
  const row = report[metric].profile[k];
  const steps = row.steps.map((s) => ({ at: s.at, mm: side === "high" ? s.mm : -s.mm }));
  const offset = Array(n).fill(0);
  for (const { at, mm: value } of steps) offset.fill(value, at);
  const corrected = mm.map((v, i) => (v === null ? null : v + offset[i]));
  const observed = mm.filter((v) => v !== null);
  const values = observed.concat(corrected.filter((v) => v !== null));
  const wide = $("chart").clientWidth >= 500;
  const w = Math.max(300, Math.round($("chart").clientWidth)),
    h = wide ? 388 : 328;
  const a = observed.some((v) => Math.abs(v) >= 6000) ? 82 : wide ? 62 : 50,
    b = w - 12,
    t = 16,
    u = h - 154,
    lo = u + 70,
    hi = h - 38;
  const font = wide ? 13 : 12;
  const x = (i) => a + ((b - a) * i) / (n - 1);
  const min = Math.min(...values),
    max = Math.max(...values);
  const spread = Math.max(2, max - min);
  const rawStep = spread / (wide ? 4 : 3);
  const power = 10 ** Math.floor(Math.log10(rawStep));
  const tick = [1, 2, 2.5, 5, 10].find((z) => z * power >= rawStep) * power;
  const bottom = Math.floor((min - spread * 0.02) / tick) * tick,
    top = Math.ceil((max + spread * 0.02) / tick) * tick;
  const y = (v) => u - ((v - bottom) * (u - t)) / (top - bottom);
  const cap = Math.max(jump, ...offset.map(Math.abs)),
    z = (v) => hi - ((v + cap) * (hi - lo)) / (2 * cap);
  view = { offset, a, b, w, n, x, y, z };
  const teal = "#006264",
    rust = "#ac3d14",
    ink = "#102f3b",
    rule = "#d1ddda";
  const line = (x1, y1, x2, y2, c, width = 1, dash = "") =>
    '<path d="M' +
    x1 +
    " " +
    y1 +
    "L" +
    x2 +
    " " +
    y2 +
    '" stroke="' +
    c +
    '" stroke-width="' +
    width +
    '" stroke-dasharray="' +
    dash +
    '"/>';
  const txt = (x, y, s, align = "end", color = "#47616a") =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" text-anchor="' +
    align +
    '" fill="' +
    color +
    '">' +
    s +
    "</text>";
  let svg =
    '<title id="chartTitle">' +
    tr("level") +
    '</title><desc id="chartDesc">' +
    tr(metric) +
    " · " +
    tr(side) +
    " · " +
    format(row[side]) +
    " " +
    unit() +
    " · " +
    tr("inspect") +
    "</desc>";
  svg += '<g font-family="system-ui" font-size="' + font + '">';
  for (let j = 0; j <= Math.round((top - bottom) / tick); j++) {
    const value = bottom + j * tick;
    const label = +value.toFixed(2);
    svg +=
      line(a, y(value), b, y(value), value === 0 ? "#a6b9b6" : rule) + txt(a - 7, y(value) + 4, label);
  }
  svg += txt(a, u + 43, tr("correction"), "start", rust);
  for (const v of [-cap, 0, cap])
    svg += line(a, z(v), b, z(v), v === 0 ? "#94a7a4" : rule) + txt(a - 7, z(v) + 4, signed(v));
  const count = Math.max(2, Math.floor((b - a) / 88) + 1);
  for (let j = 0; j < count; j++) {
    const i = Math.round(((n - 1) * j) / (count - 1)),
      xx = x(i);
    svg += line(xx, t, xx, u, rule, 1, "3 4") + line(xx, lo, xx, hi, rule, 1, "3 4");
    svg += txt(xx, hi + 24, month(i), j === 0 ? "start" : j === count - 1 ? "end" : "middle");
  }
  const trace = (sequence, c, width, dash = "") => {
    let path = "",
      dots = "";
    for (let i = 0; i < n; i++) {
      if (sequence[i] === null) continue;
      const initial = i === 0 || sequence[i - 1] === null;
      const xx = x(i).toFixed(2),
        yy = y(sequence[i]).toFixed(2);
      path += (initial ? "M" : "L") + xx + " " + yy;
      if (initial && (i === n - 1 || sequence[i + 1] === null))
        dots += '<circle cx="' + xx + '" cy="' + yy + '" r="2.1" fill="' + c + '"/>';
    }
    return (
      '<path d="' +
      path +
      '" stroke="' +
      c +
      '" fill="none" stroke-width="' +
      width +
      '" stroke-linejoin="round" stroke-dasharray="' +
      dash +
      '"/>' +
      dots
    );
  };
  svg += trace(mm, teal, 1.5);
  if (steps.length) svg += trace(corrected, rust, 1.2, "5 2");
  let stepLine = "M" + a + " " + z(0);
  for (let j = 0; j < steps.length; j++) {
    const s = steps[j],
      start = x(s.at),
      end = j + 1 < steps.length ? x(steps[j + 1].at) : b;
    stepLine += "H" + start + "V" + z(s.mm);
    svg +=
      '<rect x="' +
      start +
      '" y="' +
      Math.min(z(0), z(s.mm)) +
      '" width="' +
      (end - start) +
      '" height="' +
      Math.abs(z(s.mm) - z(0)) +
      '" fill="#fbe0ca"/>';
  }
  svg += '<path d="' + stepLine + "H" + b + '" stroke="' + rust + '" stroke-width="2.5" fill="none"/>';
  for (const i of anchors)
    svg +=
      '<path d="M0 -5L5 0L0 5L-5 0Z" fill="' +
      ink +
      '" stroke="white" transform="translate(' +
      x(i) +
      " " +
      z(0) +
      ')"/>';
  svg += '</g><g id="cursor"></g>';
  $("chart").setAttribute("viewBox", "0 0 " + w + " " + h);
  $("chart").innerHTML = svg;
  inspect();
}
function inspect() {
  const i = Number($("month").value),
    v = report.input.mm[i],
    m = view.offset[i],
    x = view.x(i);
  put("date", month(i));
  const dot = (y, c) =>
    '<circle cx="' + x + '" cy="' + y + '" r="4" stroke="white" fill="' + c + '" stroke-width="1.5"/>';
  $("cursor").innerHTML =
    '<path d="M' +
    x +
    " 8V" +
    view.z(-Math.max(report.input.jump, ...view.offset.map(Math.abs))) +
    '" stroke="#102f3b" stroke-dasharray="3 3"/>' +
    (v === null ? "" : dot(view.y(v), "#006264") + dot(view.y(v + m), "#ac3d14")) +
    dot(view.z(m), "#ac3d14");
  $("sample").innerHTML =
    (v === null ? pick("Missing", "缺测") : v + " → " + (v + m) + " mm") +
    ' · <span id="offset">' +
    pick("Offset ", "偏移 ") +
    signed(m) +
    " mm</span>";
  $("month").setAttribute("aria-valuetext", month(i) + " · " + $("sample").textContent);
}
function selectMonth(i) {
  $("month").value = i;
  inspect();
}
$("month").oninput = inspect;
$("chart").onclick = (e) => {
  const rect = $("chart").getBoundingClientRect();
  const xx = ((e.clientX - rect.x) * view.w) / rect.width;
  selectMonth(Math.round(((xx - view.a) / (view.b - view.a)) * (view.n - 1)));
};

function render() {
  if (!report) return;
  const { input } = report,
    stat = report[metric],
    row = stat.profile[k];
  for (const id of ["trend", "acceleration", "low", "high"])
    $(id).setAttribute("aria-pressed", String(id === metric || id === side));
  put(
    "coverage",
    month(0) +
      " – " +
      month(input.mm.length - 1) +
      " · " +
      input.mm.filter((v) => v === null).length +
      pick(" missing", " 个月缺测"),
  );
  put("source", tr(source));
  put("measure", tr(metric));
  put("unit", unit());
  put("base", format(stat.base));
  put("minimum", format(row.low));
  put("maximum", format(row.high));
  $("minimum").dataset.on = side === "low";
  $("maximum").dataset.on = side === "high";
  const left = row.low > 0,
    right = row.high < 0;
  put(
    "finding",
    pick("Up to " + k + " changes · ", "最多 " + k + " 次变化 · ") +
      (left
        ? pick("Stays positive", "始终为正")
        : right
          ? pick("Stays negative", "始终为负")
          : pick("Includes zero", "区间含零")),
  );
  put("touch", row.touch === null ? pick("Unreachable", "无法达到") : format(row.touch) + " mm");
  put("selected", k);
  put(
    "profileHint",
    pick(
      "Choose a row to inspect its two limits. Bars are centred on the original fit.",
      "选择一行查看区间上下界，横条中心是原始拟合值。",
    ) +
      " · " +
      unit(),
  );
  const extent = Math.max(...stat.profile.map((p) => p.high - stat.base)) || 1;
  $("profile").replaceChildren(
    ...stat.profile.map((p) => {
      const btn = document.createElement("button");
      btn.dataset.budget = p.budget;
      btn.setAttribute("aria-pressed", String(k === p.budget));
      btn.setAttribute(
        "aria-label",
        tr("atMost") +
          " " +
          p.budget +
          ", " +
          tr("minimum") +
          " " +
          format(p.low) +
          ", " +
          tr("maximum") +
          " " +
          format(p.high) +
          " " +
          unit(),
      );
      const width = Math.max(0, ((p.high - stat.base) / extent) * 100);
      btn.innerHTML =
        "<span>" +
        p.budget +
        "</span><span>" +
        format(p.low) +
        '</span><span class="track"><i style="left:' +
        (50 - width / 2) +
        "%;width:" +
        width +
        '%"></i></span><span>' +
        format(p.high) +
        "</span>";
      btn.onclick = () => {
        k = p.budget;
        render();
        $("profile").children[k].focus({ preventScroll: true });
      };
      return btn;
    }),
  );
  put(
    "direction",
    tr(side) +
      " · " +
      pick(
        "New offset at each change. Select a date to inspect.",
        "各次变化后的累计偏移。选择日期查看水位。",
      ),
  );
  $("steps").replaceChildren(
    ...row.steps.map((s) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.innerHTML =
        "<span>" +
        month(s.at) +
        "</span><strong>" +
        signed(side === "high" ? s.mm : -s.mm) +
        " mm</strong>";
      btn.onclick = () => {
        selectMonth(s.at);
        $("month").focus();
      };
      li.append(btn);
      return li;
    }),
  );
  if (!row.steps.length) {
    const li = document.createElement("li");
    li.textContent = pick("No changes · 0 mm", "无变化 · 0 毫米");
    $("steps").append(li);
  }
  const check = stat.check;
  put("checkHeading", pick("Which month would be most useful to verify?", "优先核查哪个月？"));
  put(
    "checkDetails",
    pick(
      "Narrowest " +
        (metric === "trend" ? "trend" : "acceleration") +
        " interval if one additional month has verified zero offset. Full budget of " +
        input.budget +
        " changes.",
      "若多核实一个月的偏移为零，最多允许 " +
        input.budget +
        " 次变化时，" +
        tr(metric) +
        " 的最窄区间如下。",
    ),
  );
  const ok = check?.at != null;
  put(
    "checkDate",
    ok
      ? month(check.at) +
          " · " +
          check.at +
          (input.mm[check.at] === null ? pick(" (missing observation)", "（观测缺失）") : "")
      : pick("No single anchor narrows this interval.", "增加任一单个锚点都无法缩小区间。"),
  );
  put("checkRange", ok ? " · " + format(check.low) + " … " + format(check.high) + " " + unit() : "");
  put("addAnchor", pick("Test this anchor", "试加此锚点"));
  $("addAnchor").disabled = !ok;
  draw();
}
const fields = ["jump", "gap", "levels", "budget"];
function restore() {
  $("json").value = JSON.stringify(report.input, null, 2);
  put("error", "");
}
function state(tag, msg = "") {
  busy = tag === "busy";
  $("workspace").inert = busy;
  $("status").dataset.state = tag;
  put("status", msg);
  for (const id of ["preset", "load", "json"]) $(id).disabled = busy;
  for (const id of ["download", "reset"]) $(id).disabled = busy || !report;
}
function update(input, choice, attribution, reset = false, feedback = "formError") {
  worker?.terminate();
  state("busy", tr("busy"));
  put("error", "");
  put("formError", "");
  const fail = (msg) => {
    worker?.terminate();
    $("preset").value = origin;
    if (!report) {
      state("error", msg);
      return;
    }
    state("ready");
    put(feedback, (zh ? "请检查输入。 " : "") + msg);
  };
  try {
    worker = new Worker(new URL("./worker.mjs", import.meta.url), { type: "module" });
    const pending = worker;
    worker.onerror = () => {
      if (worker === pending) fail(tr("failed"));
    };
    worker.onmessage = ({ data }) => {
      if (worker !== pending) return;
      worker.terminate();
      if (data.error) return fail(data.error);
      report = data.report;
      source = attribution;
      origin = choice;
      const { input } = report;
      $("workspace").hidden = false;
      $("preset").value = choice;
      $("gap").max = input.mm.length;
      for (const f of fields) $(f).value = input[f];
      $("anchors").value = input.anchors.join(", ");
      $("month").max = input.mm.length - 1;
      k = input.budget;
      if (reset) {
        side = "high";
        metric = "trend";
        $("month").value = report.trend.profile[k].steps[0]?.at ?? Math.floor(input.mm.length / 2);
      }
      restore();
      state("ready");
      render();
    };
    worker.postMessage(input);
  } catch {
    fail(tr("failed"));
  }
}
$("language").onclick = () => {
  zh = !zh;
  translate();
  render();
};
$("preset").onchange = () => {
  const key = $("preset").value;
  update(examples[key], key, key === "synthetic" ? "generated" : "noaa", true);
};
for (const key of ["trend", "acceleration"])
  $(key).onclick = () => {
    metric = key;
    render();
  };
for (const key of ["low", "high"])
  $(key).onclick = () => {
    side = key;
    render();
  };
$("parameters").oninput = () => put("formError", "");
$("parameters").onsubmit = (e) => {
  e.preventDefault();
  const input = { ...report.input };
  for (const f of fields) {
    if (!/^[0-9]+$/.test($(f).value))
      return put("formError", pick("Use whole numbers.", "请使用整数。"));
    input[f] = $(f).valueAsNumber;
  }
  const raw = $("anchors").value.trim();
  const values = raw ? raw.split(",").map((x) => x.trim()) : [];
  if (values.some((x) => !/^[0-9]+$/.test(x)))
    return put("formError", pick("Use comma-separated month indices.", "请用英文逗号分隔月份编号。"));
  input.anchors = values.map(Number);
  update(input, "custom", source);
};
$("addAnchor").onclick = () => {
  const at = report[metric].check.at;
  if (at === null) return;
  update(
    { ...report.input, anchors: [...report.input.anchors, at].sort((a, b) => a - b) },
    "custom",
    source,
  );
};
$("json").oninput = () => put("error", "");
$("load").onclick = () => {
  try {
    update(parseInput($("json").value), "custom", "imported", true, "error");
  } catch (e) {
    put(
      "error",
      e instanceof SyntaxError
        ? pick("Invalid JSON syntax.", "JSON 语法有误。")
        : (zh ? "请核对输入。 " : "") + e.message,
    );
  }
};
$("reset").onclick = restore;
$("download").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2) + "\n"], { type: "application/json" }),
  );
  a.download = "datumwake-report.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
new ResizeObserver(() => {
  if (report && !busy) draw();
}).observe($("chart"));
translate();
update(examples.bay, "bay", "noaa", true);
