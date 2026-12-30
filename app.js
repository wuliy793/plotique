/* Plotique — interface, graph drawing, and expression state. */
(function () {
  "use strict";

  const M = window.MathKit;

  const LIGHT_PALETTE = ["#3b62f6", "#f25f5c", "#e39a12", "#12a67c", "#8b5cf6", "#0e9dd4", "#e04f8a", "#76ad25"];
  const DARK_PALETTE = ["#6f8cff", "#ff7b7b", "#ffc44d", "#39d5aa", "#a78bfa", "#4cc9f0", "#ff79b0", "#a3d95b"];

  const THEMES = {
    light: {
      bg: "#fbfaf5",
      glow: "rgba(255,255,255,0.86)",
      minor: "rgba(27,31,47,0.036)",
      major: "rgba(27,31,47,0.078)",
      axis: "rgba(27,31,47,0.46)",
      label: "rgba(38,42,61,0.55)",
      cursor: "rgba(34,39,60,0.3)",
      tooltipBg: "#121622",
      tooltipText: "#f8f6ef",
      pointStroke: "#fbfaf5",
      shadingAlpha: 36,
      palette: LIGHT_PALETTE
    },
    dark: {
      bg: "#0d1018",
      glow: "rgba(53,68,119,0.2)",
      minor: "rgba(255,255,255,0.033)",
      major: "rgba(255,255,255,0.076)",
      axis: "rgba(255,255,255,0.42)",
      label: "rgba(228,233,252,0.55)",
      cursor: "rgba(210,220,255,0.3)",
      tooltipBg: "#f3f0e6",
      tooltipText: "#171b2b",
      pointStroke: "#0d1018",
      shadingAlpha: 58,
      palette: DARK_PALETTE
    }
  };

  const STORAGE_KEY = "plotique:state:v1";
  const MIN_SCALE = 6;
  const MAX_SCALE = 900;
  const RESERVED = new Set(["x", "y", "t", "r", "e", "theta"]);

  const DEFAULT_ROWS = [
    { text: "y = 2 sin(2x) e^(-0.12x^2)", color: 0 },
    { text: "x^2 + y^2 = 25", color: 1 },
    { text: "y = 0.35(x + 2)^2 - 4", color: 2 }
  ];

  const GALLERY = [
    {
      title: "心之所向",
      tag: "PARAMETRIC",
      desc: "用参数方程画一颗会呼吸的心。",
      rows: [{ text: "(2(sin t)^3, 2cos t - 0.77cos 2t - 0.31cos 3t - 0.15cos 4t)", color: 1 }],
      zoom: 2.55,
      centerY: -0.85,
      thumb: `<svg viewBox="0 0 180 100"><path d="M90 80C66 63 49 49 50 32c1-16 21-17 40 1 19-18 39-17 40-1 1 17-16 31-40 48Z" fill="rgba(242,95,92,.10)" stroke="#f25f5c" stroke-width="2.4" stroke-linejoin="round"/><path d="M62 32c3-6 11-7 18-2" fill="none" stroke="#f25f5c" stroke-width="1.5" stroke-linecap="round" opacity=".45"/></svg>`
    },
    {
      title: "三叶玫瑰",
      tag: "POLAR",
      desc: "r = 4cos(3θ)，三片花瓣，三次相遇。",
      rows: [{ text: "r = 4cos(3θ)", color: 6 }],
      zoom: 1.35,
      thumb: `<svg viewBox="0 0 180 100"><g transform="translate(90 50)" fill="rgba(224,79,138,.08)" stroke="#e04f8a" stroke-width="2.2" stroke-linejoin="round"><path d="M0 0C-24-20-17-39 0-39S24-20 0 0Z"/><path d="M0 0C-24-20-17-39 0-39S24-20 0 0Z" transform="rotate(120)"/><path d="M0 0C-24-20-17-39 0-39S24-20 0 0Z" transform="rotate(240)"/><circle r="3" fill="#e04f8a" stroke="none"/></g></svg>`
    },
    {
      title: "蝴蝶曲线",
      tag: "POLAR",
      desc: "藏在极坐标里的蝴蝶，需要 24π 的耐心。",
      rows: [{ text: "r = e^(sin θ) - 2cos(4θ) + (sin((2θ - pi)/24))^5 {0 <= θ <= 24pi}", color: 4 }],
      zoom: 1.25,
      centerY: 0.8,
      thumb: `<svg viewBox="0 0 180 100"><path d="M90 52C76 28 45 19 40 37c-4 17 20 23 48 17 28 6 52 0 48-17-5-18-36-9-50 15Z" fill="rgba(139,92,246,.10)" stroke="#8b5cf6" stroke-width="2.2" stroke-linejoin="round"/><path d="M90 52c-12 10-31 15-37 5M90 52c12 10 31 15 37 5M90 50v22" fill="none" stroke="#8b5cf6" stroke-width="2" stroke-linecap="round"/><circle cx="90" cy="43" r="2.5" fill="#8b5cf6"/></svg>`
    },
    {
      title: "笛卡尔叶形线",
      tag: "IMPLICIT",
      desc: "x³ + y³ = 3xy，一个优雅的隐函数。",
      rows: [{ text: "x^3 + y^3 = 3xy", color: 3 }],
      zoom: 1.55,
      thumb: `<svg viewBox="0 0 180 100"><path d="M35 83C57 35 76 17 113 22c35 5 35 40 10 52-24 11-58 14-88 9Z" fill="rgba(18,166,124,.08)" stroke="#12a67c" stroke-width="2.3"/><path d="M28 90 150 12" fill="none" stroke="#12a67c" stroke-width="1.6" stroke-dasharray="4 5" opacity=".48"/></svg>`
    },
    {
      title: "阻尼波",
      tag: "FUNCTION",
      desc: "指数衰减与正弦的合奏。",
      rows: [{ text: "y = e^(-0.15x) sin(4x)", color: 0 }],
      zoom: 0.95,
      thumb: `<svg viewBox="0 0 180 100"><path d="M10 50h160M90 10v80" fill="none" stroke="#292d3e" stroke-width="1" opacity=".12"/><path d="M8 47c8-30 12 30 20 5s12 24 20 1 12 20 20 0 12 16 20-1 12 12 20 1 12 9 20 0 12 6 20 2" fill="none" stroke="#3b62f6" stroke-width="2.3" stroke-linecap="round"/></svg>`
    },
    {
      title: "抛物线滑块",
      tag: "SLIDER",
      desc: "拖动 a，看抛物线如何生长。",
      rows: [
        { text: "a = 1", color: 4 },
        { text: "y = a x^2", color: 2 },
        { text: "y = a(x - 2)^2 - 3", color: 3 }
      ],
      zoom: 0.95,
      centerY: -2.2,
      thumb: `<svg viewBox="0 0 180 100"><path d="M10 55h160M90 8v86" fill="none" stroke="#292d3e" stroke-width="1" opacity=".12"/><path d="M55 8c7 37 15 55 35 55s28-18 35-55" fill="none" stroke="#e39a12" stroke-width="2.2"/><path d="M92 87c10-14 21-26 39-43" fill="none" stroke="#12a67c" stroke-width="2.2"/><circle cx="118" cy="54" r="4" fill="#fbf8ef" stroke="#fdfcf8" stroke-width="0"/></svg>`
    },
    {
      title: "不等式花园",
      tag: "INEQUALITY",
      desc: "填色区域讲述集合的交集。",
      rows: [
        { text: "x^2 + y^2 <= 16", color: 5 },
        { text: "y >= x^2 - 4", color: 2 }
      ],
      zoom: 1.45,
      thumb: `<svg viewBox="0 0 180 100"><circle cx="90" cy="43" r="34" fill="rgba(14,157,212,.14)" stroke="#0e9dd4" stroke-width="2"/><path d="M38 42c20 29 62 34 104 0-5 34-25 48-52 48S43 77 38 42Z" fill="rgba(227,154,18,.13)" stroke="#e39a12" stroke-width="2"/><path d="M26 49h128" fill="none" stroke="#292d3e" stroke-width="1" opacity=".15"/></svg>`
    },
    {
      title: "李萨如曲线",
      tag: "PARAMETRIC",
      desc: "频率之比 3:4 的优雅舞步。",
      rows: [{ text: "(3sin(3t), 3sin(4t))", color: 4 }],
      zoom: 1.4,
      thumb: `<svg viewBox="0 0 180 100"><path d="M22 50c0-34 146-34 146 0s-146 34-146 0Z" fill="none" stroke="#8b5cf6" stroke-width="2.1"/><path d="M50 15c32 0 32 70 0 70M130 15c-32 0-32 70 0 70" fill="none" stroke="#8b5cf6" stroke-width="2.1" opacity=".72"/><circle cx="90" cy="50" r="3" fill="#8b5cf6"/></svg>`
    }
  ];
  const KEYPAD = [
    { label: "x", insert: "x" },
    { label: "y", insert: "y" },
    { label: "θ", insert: "θ" },
    { label: "π", insert: "π" },
    { label: "t", insert: "t" },
    { label: "e", insert: "e" },
    { label: "x²", insert: "^2" },
    { label: "x³", insert: "^3" },
    { label: "√x", insert: "sqrt()", caret: -1 },
    { label: "sin", insert: "sin()", caret: -1 },
    { label: "cos", insert: "cos()", caret: -1 },
    { label: "tan", insert: "tan()", caret: -1 },
    { label: "ln", insert: "ln()", caret: -1 },
    { label: "log", insert: "log()", caret: -1 },
    { label: "|x|", insert: "abs()", caret: -1 },
    { label: "≤", insert: " ≤ " },
    { label: "≥", insert: " ≥ " },
    { label: "( )", insert: "()", caret: -1 }
  ];

  const $ = (id) => document.getElementById(id);
  const dom = {};
  let rows = [];
  let params = {};
  let nextRowId = 1;
  let activeRowId = null;
  let selection = { start: 0, end: 0 };
  let uiState = { theme: "light", showGrid: true };
  let pendingView = null;
  let initialViewApplied = false;

  let W = 0;
  let H = 0;
  let DPR = 1;
  let ctx = null;
  let view = { cx: 0, cy: 0, scale: 50 };
  let hoverScreen = null;
  const pointers = new Map();
  let dragLast = null;
  let pinchLastDistance = null;

  let raf = 0;
  let saveTimer = 0;
  let toastTimer = 0;
  let hintTimer = 0;
  let maskCanvas = document.createElement("canvas");
  let maskCtx = maskCanvas.getContext("2d");

  /* ─────────────────────────────────────────────────────────────
     Parsing / expression analysis
     ───────────────────────────────────────────────────────────── */

  const isInequality = (op) => op === "<" || op === ">" || op === "<=" || op === ">=";

  function extractRestrictions(source) {
    const s = String(source || "").trim();
    if (!s.includes("{")) return { body: s, restriction: "" };
    let paren = 0;
    let start = -1;
    for (let i = 0; i < s.length; i += 1) {
      const ch = s[i];
      if (ch === "(") paren += 1;
      else if (ch === ")") paren = Math.max(0, paren - 1);
      else if (ch === "{" && paren === 0) {
        start = i;
        break;
      }
    }
    if (start < 0) throw new Error("花括号要放在表达式末尾，用来限制定义域");
    let braceDepth = 0;
    let end = -1;
    for (let i = start; i < s.length; i += 1) {
      if (s[i] === "{") braceDepth += 1;
      else if (s[i] === "}") {
        braceDepth -= 1;
        if (braceDepth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end < 0) throw new Error("限制条件缺少右花括号 }");
    if (s.slice(end + 1).trim()) throw new Error("限制条件后面不能再写其他内容");
    return {
      body: s.slice(0, start).trim(),
      restriction: s.slice(start + 1, end).trim()
    };
  }

  function compilePart(value) {
    return typeof value === "string" ? M.compile(value) : value;
  }

  function makeComparison(left, op, right) {
    const lhs = compilePart(left);
    const rhs = compilePart(right);
    return {
      left: lhs,
      right: rhs,
      op,
      strict: op === "<" || op === ">",
      holds(env) {
        const a = lhs.eval(env);
        const b = rhs.eval(env);
        if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
        switch (op) {
          case "<": return a < b;
          case ">": return a > b;
          case "<=": return a <= b;
          case ">=": return a >= b;
          case "=": return Math.abs(a - b) <= 1e-8 * (1 + Math.abs(a) + Math.abs(b));
          default: return false;
        }
      }
    };
  }

  function combineConditions(list) {
    return {
      list,
      holds(env) {
        for (let i = 0; i < list.length; i += 1) {
          if (!list[i].holds(env)) return false;
        }
        return true;
      }
    };
  }

  function parseRestrictions(text) {
    if (!text) return { list: [], combined: combineConditions([]), vars: new Set(), hasRangeHint: false };
    const list = [];
    const vars = new Set();
    const pieces = M.splitTopLevel(text, ",");
    for (const piece of pieces) {
      if (!piece) throw new Error("限制条件里有一项是空的");
      const { parts, ops } = M.splitRelations(piece);
      if (!ops.length) throw new Error("限制条件要写成 x > 0 或 -π < x < π 这样");
      if (parts.some((part) => !part)) throw new Error("限制条件不完整");
      if (ops.length === 1) {
        const comp = makeComparison(parts[0], ops[0], parts[1]);
        comp.left.vars.forEach((v) => vars.add(v));
        comp.right.vars.forEach((v) => vars.add(v));
        list.push(comp);
      } else if (ops.some((op) => op === "=")) {
        throw new Error("连写的限制条件里不能使用等号");
      } else {
        for (let i = 0; i < ops.length; i += 1) {
          const comp = makeComparison(parts[i], ops[i], parts[i + 1]);
          comp.left.vars.forEach((v) => vars.add(v));
          comp.right.vars.forEach((v) => vars.add(v));
          list.push(comp);
        }
      }
    }
    return { list, combined: combineConditions(list), vars };
  }

  function allowedFor(kind) {
    switch (kind) {
      case "explicit": return new Set(["x", "y"]);
      case "implicit": return new Set(["x", "y"]);
      case "region": return new Set(["x", "y"]);
      case "polar": return new Set(["theta", "t", "r", "x", "y"]);
      case "parametric": return new Set(["t", "theta", "x", "y"]);
      default: return new Set();
    }
  }

  function unionInto(target, set) {
    if (set) set.forEach((v) => target.add(v));
    return target;
  }

  function rangeFromConditions(conditions, variable) {
    let lo = -Infinity;
    let hi = Infinity;
    let found = false;
    const env = Object.assign({}, params);
    for (const comp of conditions) {
      const leftVar = comp.left.ast.type === "variable" ? comp.left.ast.name : null;
      const rightVar = comp.right.ast.type === "variable" ? comp.right.ast.name : null;
      let bound = NaN;
      let side = null;
      if (leftVar === variable && rightVar !== variable) {
        bound = comp.right.eval(env);
        side = "left";
      } else if (rightVar === variable && leftVar !== variable) {
        bound = comp.left.eval(env);
        side = "right";
      } else {
        continue;
      }
      if (!Number.isFinite(bound)) continue;
      if (comp.op === "<" || comp.op === "<=") {
        if (side === "left") hi = Math.min(hi, bound);
        else lo = Math.max(lo, bound);
        found = true;
      } else if (comp.op === ">" || comp.op === ">=") {
        if (side === "left") lo = Math.max(lo, bound);
        else hi = Math.min(hi, bound);
        found = true;
      } else if (comp.op === "=") {
        lo = Math.max(lo, bound - 1e-9);
        hi = Math.min(hi, bound + 1e-9);
        found = true;
      }
    }
    if (!found) return { lo: 0, hi: Math.PI * 2, found: false };
    if (!Number.isFinite(lo)) lo = Math.min(0, hi - Math.PI * 2);
    if (!Number.isFinite(hi)) hi = Math.max(Math.PI * 2, lo + Math.PI * 2);
    return { lo, hi, found };
  }

  function samplingRange(restrictionConditions) {
    let result = null;
    for (const name of ["theta", "t"]) {
      const r = rangeFromConditions(restrictionConditions, name);
      if (r.found) {
        if (!result) {
          result = { lo: r.lo, hi: r.hi };
        } else {
          result.lo = Math.max(result.lo, r.lo);
          result.hi = Math.min(result.hi, r.hi);
        }
      }
    }
    if (!result) return { lo: 0, hi: Math.PI * 2, ok: true };
    let lo = result.lo;
    let hi = result.hi;
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi - lo < 1e-9) {
      return { lo: 0, hi: Math.PI * 2, ok: false };
    }
    // Keep pathological ranges bounded and fast.
    lo = Math.max(lo, -2000);
    hi = Math.min(hi, 2000);
    return { lo, hi, ok: true };
  }

  function analyzeRow(raw, paramValues) {
    const source = M.normalize(raw).trim();
    if (!source) return { kind: "empty", error: null, vars: new Set() };

    try {
      const { body, restriction: restrictionText } = extractRestrictions(source);
      const restriction = parseRestrictions(restrictionText);
      const { parts, ops } = M.splitRelations(body);

      if (parts.some((part) => !part)) throw new Error("等号或不等号两边都要有内容");

      let parsed;
      if (ops.length === 0) {
        parsed = analyzeBareExpression(body, restriction, paramValues);
      } else if (ops.length === 1 && ops[0] === "=") {
        parsed = analyzeEquality(parts[0], parts[1], restriction, paramValues);
      } else if (ops.every(isInequality)) {
        parsed = analyzeRegion(parts, ops, restriction, paramValues);
      } else {
        throw new Error("等号和不等号要分开使用，例如 x = 1 或 y <= x^2");
      }

      if (parsed.error) return parsed;
      parsed.vars = unionInto(parsed.vars || new Set(), restriction.vars);
      parsed.allowed = allowedFor(parsed.kind);
      parsed.restriction = restriction;
      return parsed;
    } catch (error) {
      return { kind: "error", error: error.message || "这个表达式暂时看不懂", vars: new Set() };
    }
  }

  function analyzeBareExpression(body, restriction, paramValues) {
    const trimmed = body.trim();
    const stripped = M.stripOuterParens(trimmed);
    const isOuterTuple = stripped !== trimmed && M.splitTopLevel(stripped, ",").length === 2;
    const env = Object.assign({}, paramValues);

    if (isOuterTuple) {
      const pieces = M.splitTopLevel(stripped, ",");
      const fx = M.compile(pieces[0]);
      const fy = M.compile(pieces[1]);
      const vars = new Set();
      unionInto(vars, fx.vars);
      unionInto(vars, fy.vars);
      if (vars.has("t") || vars.has("theta")) {
        const range = samplingRange(restriction.list);
        if (!range.ok) return { kind: "error", error: "参数 t 的范围是空的", vars };
        return {
          kind: "parametric", fx, fy, vars,
          range,
          restrictions: combineConditions(restriction.list)
        };
      }
      const x = fx.eval(env);
      const y = fy.eval(env);
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        return { kind: "error", error: "点的坐标需要是确定的数，比如 (1, 2)", vars };
      }
      return { kind: "point", x, y, vars };
    }

    const expr = M.compile(body);
    const hasX = expr.vars.has("x");
    const hasY = expr.vars.has("y");
    if (hasY) {
      throw new Error("表达式里出现 y 时，请写成方程，例如 x^2 + y^2 = 25");
    }
    if (!hasX) {
      // A constant expression is a friendly shorthand for a horizontal line.
      return {
        kind: "explicit", fn: expr, vars: new Set(expr.vars),
        restrictions: combineConditions(restriction.list)
      };
    }
    return {
      kind: "explicit", fn: expr, vars: new Set(expr.vars),
      restrictions: combineConditions(restriction.list)
    };
  }

  function analyzeEquality(leftText, rightText, restriction, paramValues) {
    const compactLeft = leftText.replace(/\s+/g, "").toLowerCase();
    const env = Object.assign({}, paramValues);

    if (compactLeft === "y") {
      const rhs = M.compile(rightText);
      if (!rhs.vars.has("y")) {
        return {
          kind: "explicit", fn: rhs, vars: new Set(rhs.vars),
          restrictions: combineConditions(restriction.list)
        };
      }
    }

    if (compactLeft === "r") {
      const rhs = M.compile(rightText);
      if (rhs.vars.has("x") || rhs.vars.has("y")) {
        throw new Error("极坐标的 r 只能由 θ（或 t）和参数构成");
      }
      const range = samplingRange(restriction.list);
      if (!range.ok) return { kind: "error", error: "极角 θ 的范围是空的", vars: new Set(rhs.vars) };
      return {
        kind: "polar", fn: rhs, vars: new Set(rhs.vars), range,
        restrictions: combineConditions(restriction.list)
      };
    }

    if (/^[a-z]$/.test(compactLeft) && !RESERVED.has(compactLeft)) {
      const rhs = M.compile(rightText);
      const forbidden = ["x", "y", "r", "t", "theta"].find((name) => rhs.vars.has(name));
      if (!forbidden) {
        const value = rhs.eval(env);
        if (!Number.isFinite(value)) {
          throw new Error(`滑块 ${compactLeft} 的初值需要是一个数，比如 ${compactLeft} = 1`);
        }
        return {
          kind: "slider", name: compactLeft, rhs, value,
          vars: new Set(rhs.vars), allowed: new Set()
        };
      }
    }

    const lhs = M.compile(leftText);
    const rhs = M.compile(rightText);
    const vars = new Set();
    unionInto(vars, lhs.vars);
    unionInto(vars, rhs.vars);
    return {
      kind: "implicit",
      fn: {
        eval(env2) {
          return lhs.eval(env2) - rhs.eval(env2);
        }
      },
      vars,
      restrictions: combineConditions(restriction.list)
    };
  }

  function analyzeRegion(parts, ops, restriction, paramValues) {
    const env = Object.assign({}, paramValues);
    const main = [];
    const vars = new Set();
    for (let i = 0; i < ops.length; i += 1) {
      const comp = makeComparison(parts[i], ops[i], parts[i + 1]);
      comp.left.vars.forEach((v) => vars.add(v));
      comp.right.vars.forEach((v) => vars.add(v));
      main.push(comp);
    }
    if (!main.length) throw new Error("不等式不完整");
    for (const comp of restriction.list) {
      comp.left.vars.forEach((v) => vars.add(v));
      comp.right.vars.forEach((v) => vars.add(v));
    }
    return {
      kind: "region",
      boundaries: main,
      conditions: combineConditions(main.concat(restriction.list)),
      restrictions: combineConditions(restriction.list),
      holds: null,
      vars
    };
  }

  function checkMissingVariables(row) {
    const parsed = row.parsed;
    if (!parsed || parsed.error || !parsed.vars || parsed.kind === "empty") return;
    if (parsed.kind === "slider") {
      for (const v of parsed.vars) {
        if (!params.hasOwnProperty(v)) {
          parsed.error = `滑块里用到的参数 ${v} 还没有定义`;
          return;
        }
      }
      return;
    }
    for (const v of parsed.vars) {
      if (parsed.allowed && parsed.allowed.has(v)) continue;
      if (Object.prototype.hasOwnProperty.call(params, v)) continue;
      if (v === "x" || v === "y" || v === "t" || v === "theta" || v === "r") {
        parsed.error = `这个位置不能使用变量 ${v === "theta" ? "θ" : v}`;
      } else {
        parsed.error = `参数 ${v} 还没有定义，试试添加一行 ${v} = 1`;
      }
      return;
    }
  }

  function sameParams(a, b) {
    const ak = Object.keys(a);
    const bk = Object.keys(b);
    if (ak.length !== bk.length) return false;
    for (const key of ak) {
      if (!Object.prototype.hasOwnProperty.call(b, key) || Math.abs(a[key] - b[key]) > 1e-12) return false;
    }
    return true;
  }

  function compileAll(options) {
    const opts = options || {};
    const resetIds = opts.resetSliderIds || new Set();
    let converged = false;

    for (let pass = 0; pass < 5; pass += 1) {
      const before = JSON.parse(JSON.stringify(params));
      const nextParams = {};
      for (const row of rows) {
        const parsed = analyzeRow(row.text, params);
        if (parsed.kind === "slider" && !parsed.error && Number.isFinite(parsed.value)) {
          const resetThis = pass === 0 && (resetIds.has(row.id) || !Number.isFinite(row.sliderValue));
          if (resetThis || !Number.isFinite(row.sliderValue)) {
            row.sliderValue = parsed.value;
          } else {
            parsed.value = row.sliderValue;
          }
          nextParams[parsed.name] = row.sliderValue;
        }
        row.parsed = parsed;
      }
      params = nextParams;
      if (sameParams(before, params)) {
        converged = true;
        break;
      }
    }

    // One final pass with the settled parameter table, then surface missing params.
    for (const row of rows) {
      if (!row.parsed || row.parsed.kind !== "slider") {
        row.parsed = analyzeRow(row.text, params);
      }
      checkMissingVariables(row);
    }
    // A slider row can still carry a missing-parameter message.
    for (const row of rows) {
      if (row.parsed && row.parsed.kind === "slider") checkMissingVariables(row);
    }

    updateAllRowViews();
    requestDraw();
  }

  /* ─────────────────────────────────────────────────────────────
     Model helpers
     ───────────────────────────────────────────────────────────── */

  function createRow(text, color, visible, sliderValue) {
    return {
      id: nextRowId++,
      text: text || "",
      color: Number.isInteger(color) ? ((color % LIGHT_PALETTE.length) + LIGHT_PALETTE.length) % LIGHT_PALETTE.length : 0,
      visible: visible !== false,
      sliderValue: typeof sliderValue === "number" ? sliderValue : undefined,
      parsed: null
    };
  }

  function makeDefaultRows() {
    return DEFAULT_ROWS.map((row) => createRow(row.text, row.color));
  }

  function computeDefaultScale() {
    if (!W || !H) return 50;
    return Math.min(W / 20, H / 13);
  }

  function getTheme() {
    return THEMES[uiState.theme] || THEMES.light;
  }

  function colorFor(row) {
    const palette = getTheme().palette;
    return palette[row.color % palette.length];
  }

  function hexToRgba(hex, alpha) {
    const value = hex.replace("#", "");
    const r = parseInt(value.slice(0, 2), 16);
    const g = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function formatCoord(value) {
    if (!Number.isFinite(value)) return "—";
    if (Math.abs(value) < 0.0005) return "0";
    if (Math.abs(value) >= 10000) return value.toExponential(1);
    return value.toFixed(3).replace(/\.?0+$/, "");
  }

  function formatCompact(value, digits) {
    return M.formatNumber(value, digits == null ? 2 : digits);
  }

  function extractState() {
    const zoom = view.scale / Math.max(1, computeDefaultScale());
    return {
      v: 1,
      theme: uiState.theme,
      showGrid: uiState.showGrid,
      rows: rows.map((row) => ({
        text: row.text,
        color: row.color,
        visible: row.visible,
        value: row.parsed && row.parsed.kind === "slider" && Number.isFinite(row.sliderValue) ? row.sliderValue : undefined
      })),
      view: {
        cx: Number.isFinite(view.cx) ? view.cx : 0,
        cy: Number.isFinite(view.cy) ? view.cy : 0,
        zoom: Number.isFinite(zoom) ? zoom : 1
      }
    };
  }

  function encodeState(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function decodeState(text) {
    let base64 = text.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) base64 += "=";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function readInitialState() {
    let loaded = null;
    if (location.hash.startsWith("#s=")) {
      try {
        loaded = decodeState(location.hash.slice(3));
        history.replaceState(null, "", location.pathname + location.search);
      } catch (error) {
        loaded = null;
      }
    }
    if (!loaded) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) loaded = JSON.parse(raw);
      } catch (error) {
        loaded = null;
      }
    }
    return loaded;
  }

  function applyLoadedState(saved) {
    if (!saved || !Array.isArray(saved.rows)) return false;
    rows = saved.rows
      .filter((row) => row && typeof row.text === "string")
      .slice(0, 40)
      .map((row, index) => createRow(
        row.text,
        Number.isInteger(row.color) ? row.color : index,
        row.visible !== false,
        typeof row.value === "number" ? row.value : undefined
      ));
    if (!rows.length) rows = makeDefaultRows();
    uiState.theme = saved.theme === "dark" ? "dark" : "light";
    uiState.showGrid = saved.showGrid !== false;
    if (saved.view && Number.isFinite(saved.view.cx) && Number.isFinite(saved.view.cy) && Number.isFinite(saved.view.zoom)) {
      pendingView = {
        cx: saved.view.cx,
        cy: saved.view.cy,
        zoom: Math.min(30, Math.max(0.08, saved.view.zoom))
      };
    }
    return true;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(extractState()));
    } catch (error) {
      /* Storage may be unavailable in private mode; the app still works. */
    }
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 220);
  }

  /* ─────────────────────────────────────────────────────────────
     Toast / coordinate readout
     ───────────────────────────────────────────────────────────── */

  function showToast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.remove("is-visible"), 2300);
  }

  function setCoords(x, y) {
    if (!dom.coordX) return;
    dom.coordX.textContent = formatCoord(x);
    dom.coordY.textContent = formatCoord(y);
  }

  function clearCoords() {
    if (!dom.coordX) return;
    dom.coordX.textContent = "—";
    dom.coordY.textContent = "—";
  }

  /* ─────────────────────────────────────────────────────────────
     DOM: expression rows
     ───────────────────────────────────────────────────────────── */

  const EYE_OPEN = `<svg class="icon eye-open" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.7 12s3.5-6.4 9.3-6.4S21.3 12 21.3 12s-3.5 6.4-9.3 6.4S2.7 12 2.7 12Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.7" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>`;
  const EYE_CLOSED = `<svg class="icon eye-closed" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.2 3.2 20.8 20.8M9.9 5.8A10 10 0 0 1 12 5.6c5.8 0 9.3 6.4 9.3 6.4a17 17 0 0 1-3 3.5M6.2 7.4A16.7 16.7 0 0 0 2.7 12s3.5 6.4 9.3 6.4c1.3 0 2.5-.3 3.6-.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;

  function buildRowElement(row) {
    const el = document.createElement("div");
    el.className = "expr-row";
    el.dataset.id = row.id;
    el.style.setProperty("--curve", `var(--curve-${row.color})`);
    el.innerHTML = `
      <div class="expr-top">
        <span class="row-index"></span>
        <button class="swatch" type="button" title="点击切换曲线颜色" aria-label="切换曲线颜色"></button>
        <input class="expr-input" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="输入函数、方程或不等式" aria-label="数学表达式">
        <div class="row-actions">
          <button class="icon-btn eye" type="button" aria-label="隐藏或显示表达式" aria-pressed="true" title="隐藏这条表达式">${EYE_OPEN}${EYE_CLOSED}</button>
          <button class="icon-btn delete" type="button" aria-label="删除表达式" title="删除">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.8 7.2h14.4M9.3 7.2V4.8h5.4v2.4M7.2 7.2l.8 12h8l.8-12M10.3 10.7v5.3M13.7 10.7v5.3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </div>
      <div class="row-slider" hidden>
        <span class="slider-name"></span>
        <input class="slider" type="range" min="-5" max="5" step="0.1" aria-label="参数滑块">
        <output class="slider-output"></output>
      </div>
      <div class="row-error" hidden></div>
    `;

    const input = el.querySelector(".expr-input");
    const swatch = el.querySelector(".swatch");
    const eye = el.querySelector(".eye");
    const remove = el.querySelector(".delete");
    const slider = el.querySelector(".slider");
    const sliderOutput = el.querySelector(".slider-output");
    const sliderWrap = el.querySelector(".row-slider");

    input.value = row.text;
    input.addEventListener("focus", () => {
      activeRowId = row.id;
      rememberSelection();
    });
    input.addEventListener("click", rememberSelection);
    input.addEventListener("keyup", rememberSelection);
    input.addEventListener("input", () => {
      row.text = input.value;
      activeRowId = row.id;
      rememberSelection();
      // Retyping the definition of a slider (a = 1 → a = 2) should move the
      // thumb to the newly typed value, just like Desmos does.
      row.sliderValue = undefined;
      compileAll({ resetSliderIds: new Set([row.id]) });
      scheduleSave();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        addRow(row.id);
      } else if (event.key === "Escape") {
        input.blur();
      }
    });

    swatch.addEventListener("click", () => {
      row.color = (row.color + 1) % LIGHT_PALETTE.length;
      el.style.setProperty("--curve", `var(--curve-${row.color})`);
      requestDraw();
      scheduleSave();
    });

    eye.addEventListener("click", () => {
      row.visible = !row.visible;
      updateRowView(row, rows.indexOf(row));
      requestDraw();
      scheduleSave();
    });

    remove.addEventListener("click", () => {
      const index = rows.indexOf(row);
      rows = rows.filter((candidate) => candidate.id !== row.id);
      if (!rows.length) rows.push(createRow("", 0));
      if (activeRowId === row.id) activeRowId = null;
      rebuildRows();
      compileAll();
      scheduleSave();
      const next = rows[Math.min(index, rows.length - 1)];
      if (next) focusRow(next.id);
    });

    slider.addEventListener("input", () => {
      const value = Number(slider.value);
      if (!Number.isFinite(value)) return;
      row.sliderValue = value;
      if (row.parsed && row.parsed.kind === "slider") {
        row.parsed.value = value;
        params[row.parsed.name] = value;
      }
      updateSliderView(el, row);
      requestDraw();
      scheduleSave();
    });

    return el;
  }

  function focusRow(rowId) {
    const el = dom.exprList.querySelector(`.expr-row[data-id="${rowId}"]`);
    if (!el) return;
    const input = el.querySelector(".expr-input");
    input.focus({ preventScroll: false });
    const end = input.value.length;
    input.setSelectionRange(end, end);
    activeRowId = rowId;
    rememberSelection();
  }

  function rebuildRows() {
    dom.exprList.innerHTML = "";
    for (const row of rows) dom.exprList.appendChild(buildRowElement(row));
    dom.rowCount.textContent = String(rows.length);
    updateAllRowViews();
  }

  function updateSliderView(el, row) {
    const parsed = row.parsed;
    const sliderWrap = el.querySelector(".row-slider");
    if (!parsed || parsed.kind !== "slider" || parsed.error) {
      sliderWrap.hidden = true;
      return;
    }
    sliderWrap.hidden = false;
    const slider = el.querySelector(".slider");
    const output = el.querySelector(".slider-output");
    const name = el.querySelector(".slider-name");
    let value = Number.isFinite(row.sliderValue) ? row.sliderValue : parsed.value;
    if (!Number.isFinite(value)) value = 0;
    const abs = Math.abs(value);
    const span = Math.max(5, Math.ceil(abs + 1));
    let step = span <= 10 ? 0.1 : span <= 50 ? 0.5 : 1;
    if (abs > 0 && abs < 0.1) step = 0.01;
    const min = -span;
    const max = span;
    slider.min = String(min);
    slider.max = String(max);
    slider.step = String(step);
    slider.value = String(value);
    sliderWrap.style.setProperty("--curve", `var(--curve-${row.color})`);
    const percent = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
    slider.style.setProperty("--fill", `${percent}%`);
    name.textContent = parsed.name;
    const decimals = step < 0.05 ? 2 : step < 1 ? 1 : 0;
    output.textContent = `${parsed.name} = ${value.toFixed(decimals)}`;
  }

  function updateRowView(row, index) {
    const el = dom.exprList.querySelector(`.expr-row[data-id="${row.id}"]`);
    if (!el) return;
    const parsed = row.parsed || { kind: "empty", error: null };
    el.querySelector(".row-index").textContent = String(index + 1);
    el.classList.toggle("is-hidden", !row.visible);
    el.classList.toggle("is-invalid", Boolean(parsed.error));
    el.style.setProperty("--curve", `var(--curve-${row.color})`);

    const eye = el.querySelector(".eye");
    eye.setAttribute("aria-pressed", row.visible ? "true" : "false");
    eye.title = row.visible ? "隐藏这条表达式" : "显示这条表达式";

    const errorEl = el.querySelector(".row-error");
    if (parsed.error) {
      errorEl.hidden = false;
      errorEl.textContent = parsed.error;
    } else {
      errorEl.hidden = true;
      errorEl.textContent = "";
    }
    updateSliderView(el, row);
  }

  function updateAllRowViews() {
    rows.forEach((row, index) => updateRowView(row, index));
    if (dom.rowCount) dom.rowCount.textContent = String(rows.length);
  }

  function addRow(afterId) {
    const color = rows.length ? (rows[rows.length - 1].color + 1) % LIGHT_PALETTE.length : 0;
    const row = createRow("", color);
    if (afterId != null) {
      const index = rows.findIndex((candidate) => candidate.id === afterId);
      rows.splice(index >= 0 ? index + 1 : rows.length, 0, row);
    } else {
      rows.push(row);
    }
    rebuildRows();
    compileAll();
    focusRow(row.id);
    const rowEl = dom.exprList.querySelector(`.expr-row[data-id="${row.id}"]`);
    if (rowEl) rowEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    scheduleSave();
  }

  function rememberSelection() {
    const active = document.activeElement;
    if (active && active.classList && active.classList.contains("expr-input")) {
      const rowEl = active.closest(".expr-row");
      if (rowEl) activeRowId = Number(rowEl.dataset.id);
      selection.start = active.selectionStart == null ? active.value.length : active.selectionStart;
      selection.end = active.selectionEnd == null ? active.value.length : active.selectionEnd;
    }
  }

  function getActiveInput() {
    let row = rows.find((candidate) => candidate.id === activeRowId);
    if (!row) row = rows[rows.length - 1];
    if (!row) {
      addRow();
      row = rows[rows.length - 1];
    }
    const el = dom.exprList.querySelector(`.expr-row[data-id="${row.id}"] .expr-input`);
    if (!el) return null;
    return { row, input: el };
  }

  function insertToken(token, caretDelta) {
    rememberSelection();
    const active = getActiveInput();
    if (!active) return;
    const { row, input } = active;
    const value = input.value;
    const start = Math.min(selection.start == null ? value.length : selection.start, value.length);
    const end = Math.min(selection.end == null ? start : selection.end, value.length);
    let insert = token;
    let caret = start + insert.length + (caretDelta || 0);

    if (token.endsWith("()") && end > start) {
      insert = token.slice(0, -2) + "(" + value.slice(start, end) + ")";
      caret = start + insert.length;
    }

    const next = value.slice(0, start) + insert + value.slice(end);
    input.value = next;
    row.text = next;
    row.sliderValue = undefined;
    input.focus();
    const safeCaret = Math.max(0, Math.min(next.length, caret));
    input.setSelectionRange(safeCaret, safeCaret);
    selection.start = safeCaret;
    selection.end = safeCaret;
    activeRowId = row.id;
    compileAll({ resetSliderIds: new Set([row.id]) });
    scheduleSave();
  }

  /* ─────────────────────────────────────────────────────────────
     Canvas sizing / coordinates
     ───────────────────────────────────────────────────────────── */

  function pxToX(px) {
    return view.cx + (px - W / 2) / view.scale;
  }

  function pxToY(py) {
    return view.cy - (py - H / 2) / view.scale;
  }

  function xToPx(x) {
    return W / 2 + (x - view.cx) * view.scale;
  }

  function yToPx(y) {
    return H / 2 - (y - view.cy) * view.scale;
  }

  function resizeCanvas() {
    const rect = dom.canvas.getBoundingClientRect();
    const nextW = Math.max(1, Math.round(rect.width));
    const nextH = Math.max(1, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (nextW === W && nextH === H && nextDpr === DPR) return;
    W = nextW;
    H = nextH;
    DPR = nextDpr;
    dom.canvas.width = Math.max(1, Math.round(W * DPR));
    dom.canvas.height = Math.max(1, Math.round(H * DPR));
    ctx = dom.canvas.getContext("2d");
    if (!initialViewApplied) {
      initialViewApplied = true;
      const base = computeDefaultScale();
      if (pendingView) {
        view.cx = pendingView.cx;
        view.cy = pendingView.cy;
        view.scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, base * pendingView.zoom));
        pendingView = null;
      } else {
        view.cx = 0;
        view.cy = 0;
        view.scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, base));
      }
    }
    requestDraw();
  }

  function resetView() {
    view.cx = 0;
    view.cy = 0;
    view.scale = computeDefaultScale();
    requestDraw();
    scheduleSave();
  }

  function zoomAt(factor, sx, sy) {
    const anchorX = sx == null ? W / 2 : sx;
    const anchorY = sy == null ? H / 2 : sy;
    const wx = pxToX(anchorX);
    const wy = pxToY(anchorY);
    const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale * factor));
    view.scale = nextScale;
    view.cx = wx - (anchorX - W / 2) / nextScale;
    view.cy = wy + (anchorY - H / 2) / nextScale;
    requestDraw();
    scheduleSave();
  }

  /* ─────────────────────────────────────────────────────────────
     Drawing
     ───────────────────────────────────────────────────────────── */

  function requestDraw() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      draw();
    });
  }

  function draw() {
    if (!ctx || !W || !H) return;
    const theme = getTheme();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Warm paper base with a soft corner light.
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, W, H);
    const wash = ctx.createRadialGradient(W * 0.82, H * 0.08, 0, W * 0.82, H * 0.08, Math.max(W, H) * 0.86);
    wash.addColorStop(0, theme.glow);
    wash.addColorStop(0.6, "rgba(255,255,255,0)");
    wash.addColorStop(1, "rgba(255,255,255,0)");
    if (uiState.theme === "light") {
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, W, H);
    }

    // Shaded inequalities sit underneath the grid.
    for (const row of rows) {
      if (!row.visible || !row.parsed || row.parsed.error) continue;
      if (row.parsed.kind === "region") drawRegionFill(row, colorFor(row));
    }

    drawGrid(theme);

    // Curves and points.
    for (const row of rows) {
      if (!row.visible || !row.parsed || row.parsed.error) continue;
      const parsed = row.parsed;
      const color = colorFor(row);
      if (parsed.kind === "explicit") drawExplicit(parsed, color);
      else if (parsed.kind === "polar") drawPolar(parsed, color);
      else if (parsed.kind === "parametric") drawParametric(parsed, color);
      else if (parsed.kind === "point") drawPoint(parsed.x, parsed.y, color, parsed);
      else if (parsed.kind === "implicit") {
        drawContour(parsed.fn, parsed.restrictions ? parsed.restrictions.holds : null, color, false);
      } else if (parsed.kind === "region") {
        for (const boundary of parsed.boundaries) {
          drawComparisonContour(boundary, parsed.restrictions ? parsed.restrictions.holds : null, color, boundary.strict);
        }
      }
    }

    drawHover(theme);
  }

  function currentGridStep() {
    const target = Math.max(56, Math.min(92, Math.min(W, H) / 9));
    const raw = target / view.scale;
    const power = Math.pow(10, Math.floor(Math.log10(raw)));
    const fraction = raw / power;
    let nice;
    if (fraction < 1.5) nice = 1;
    else if (fraction < 3.2) nice = 2;
    else if (fraction < 6.5) nice = 5;
    else nice = 10;
    return nice * power;
  }

  function drawGrid(theme) {
    const step = currentGridStep();
    const minor = step / 5;
    const xMin = pxToX(0);
    const xMax = pxToX(W);
    const yMin = pxToY(H);
    const yMax = pxToY(0);
    const xAxisY = yToPx(0);
    const yAxisX = xToPx(0);
    const gx0 = Math.ceil(xMin / step - 1e-8);
    const gx1 = Math.floor(xMax / step + 1e-8);
    const gy0 = Math.ceil(yMin / step - 1e-8);
    const gy1 = Math.floor(yMax / step + 1e-8);

    ctx.lineWidth = 1;

    if (uiState.showGrid) {
      // Minor grid.
      if (minor * view.scale >= 7) {
        ctx.beginPath();
        const mx0 = Math.ceil(xMin / minor - 1e-8);
        const mx1 = Math.floor(xMax / minor + 1e-8);
        for (let i = mx0; i <= mx1; i += 1) {
          const x = Math.round(xToPx(i * minor)) + 0.5;
          ctx.moveTo(x, 0);
          ctx.lineTo(x, H);
        }
        const my0 = Math.ceil(yMin / minor - 1e-8);
        const my1 = Math.floor(yMax / minor + 1e-8);
        for (let j = my0; j <= my1; j += 1) {
          const y = Math.round(yToPx(j * minor)) + 0.5;
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
        }
        ctx.strokeStyle = theme.minor;
        ctx.stroke();
      }

      // Major grid.
      ctx.beginPath();
      for (let i = gx0; i <= gx1; i += 1) {
        const x = Math.round(xToPx(i * step)) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
      }
      for (let j = gy0; j <= gy1; j += 1) {
        const y = Math.round(yToPx(j * step)) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.strokeStyle = theme.major;
      ctx.stroke();
    }

    // Axes.
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    if (xAxisY >= -1 && xAxisY <= H + 1) {
      const y = Math.round(xAxisY) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    if (yAxisX >= -1 && yAxisX <= W + 1) {
      const x = Math.round(yAxisX) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    ctx.stroke();

    // Tick labels.
    const decimals = Math.min(6, Math.max(0, -Math.floor(Math.log10(step))));
    const xAxisVisible = xAxisY >= 0 && xAxisY <= H;
    const yAxisVisible = yAxisX >= 0 && yAxisX <= W;
    const xLabelY = xAxisVisible ? Math.min(H - 7, xAxisY + 16) : (xAxisY < 0 ? 15 : H - 8);
    ctx.font = '500 10.5px "Avenir Next", "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillStyle = theme.label;

    for (let i = gx0; i <= gx1; i += 1) {
      if (i === 0) continue;
      const value = i * step;
      const label = Number(value.toFixed(decimals)).toString();
      const px = xToPx(value);
      if (px < 14 || px > W - 14) continue;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, px, xLabelY);
    }

    for (let j = gy0; j <= gy1; j += 1) {
      if (j === 0) continue;
      const value = j * step;
      const label = Number(value.toFixed(decimals)).toString();
      const py = yToPx(value);
      if (py < 12 || py > H - 12) continue;
      if (yAxisVisible) {
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(label, Math.max(18, yAxisX - 8), py);
      } else if (yAxisX < 0) {
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(label, 7, py);
      } else {
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(label, W - 7, py);
      }
    }

    if (xAxisVisible && yAxisVisible) {
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText("0", Math.max(16, yAxisX - 7), Math.min(H - 16, xAxisY + 6));
    }
  }

  function strokeCurvePath(color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.55;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = hexToRgba(color, 0.24);
    ctx.shadowBlur = 9;
    ctx.stroke();
    ctx.restore();
  }

  function drawExplicit(parsed, color) {
    const fn = parsed.fn;
    const restrictions = parsed.restrictions ? parsed.restrictions.holds : null;
    const env = Object.assign({}, params);
    const stepPx = W > 1300 ? 1.15 : 0.9;
    const count = Math.ceil(W / stepPx);
    let previous = null;

    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.55;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let i = 0; i <= count; i += 1) {
      const px = Math.min(W, i * stepPx);
      const wx = pxToX(px);
      env.x = wx;
      delete env.y;
      let wy = fn.eval(env);
      let valid = Number.isFinite(wy) && Math.abs(wy) < 1e7;
      if (valid && restrictions) {
        env.y = wy;
        valid = restrictions(env);
      }
      if (!valid) {
        previous = null;
        continue;
      }
      const py = yToPx(wy);
      let move = !previous;
      if (previous) {
        const jump = Math.abs(wy - previous.y);
        if (jump * view.scale > H * 0.85) {
          const midX = (previous.wx + wx) / 2;
          env.x = midX;
          delete env.y;
          const midY = fn.eval(env);
          if (!Number.isFinite(midY) || midY < Math.min(previous.y, wy) - jump * 0.35 || midY > Math.max(previous.y, wy) + jump * 0.35) {
            move = true;
          }
        }
      }
      if (move) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      previous = { wx, y: wy };
    }

    ctx.shadowColor = hexToRgba(color, 0.24);
    ctx.shadowBlur = 9;
    ctx.stroke();
    ctx.restore();
  }

  function drawPolar(parsed, color) {
    const fn = parsed.fn;
    const restrictions = parsed.restrictions ? parsed.restrictions.holds : null;
    const range = parsed.range || { lo: 0, hi: Math.PI * 2 };
    const span = range.hi - range.lo;
    const samples = Math.min(18000, Math.max(1400, Math.ceil((span / (Math.PI * 2)) * 1800)));
    const env = Object.assign({}, params);
    let previous = null;

    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.45;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let i = 0; i <= samples; i += 1) {
      const theta = range.lo + (span * i) / samples;
      env.theta = theta;
      env.t = theta;
      const r = fn.eval(env);
      if (!Number.isFinite(r) || Math.abs(r) > 1e5) {
        previous = null;
        continue;
      }
      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      env.x = x;
      env.y = y;
      env.r = r;
      let valid = true;
      if (restrictions) valid = restrictions(env);
      if (!valid) {
        previous = null;
        continue;
      }
      const px = xToPx(x);
      const py = yToPx(y);
      let move = !previous;
      if (previous) {
        const dist = Math.hypot(px - previous.px, py - previous.py);
        if (dist > Math.max(W, H) * 0.72) move = true;
      }
      if (move) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      previous = { px, py };
    }

    ctx.shadowColor = hexToRgba(color, 0.22);
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();
  }

  function drawParametric(parsed, color) {
    const { fx, fy } = parsed;
    const restrictions = parsed.restrictions ? parsed.restrictions.holds : null;
    const range = parsed.range || { lo: 0, hi: Math.PI * 2 };
    const span = range.hi - range.lo;
    const samples = Math.min(22000, Math.max(1400, Math.ceil((span / (Math.PI * 2)) * 2200)));
    const env = Object.assign({}, params);
    let previous = null;

    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.55;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let i = 0; i <= samples; i += 1) {
      const t = range.lo + (span * i) / samples;
      env.t = t;
      env.theta = t;
      const x = fx.eval(env);
      const y = fy.eval(env);
      if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 1e6 || Math.abs(y) > 1e6) {
        previous = null;
        continue;
      }
      env.x = x;
      env.y = y;
      let valid = true;
      if (restrictions) valid = restrictions(env);
      if (!valid) {
        previous = null;
        continue;
      }
      const px = xToPx(x);
      const py = yToPx(y);
      let move = !previous;
      if (previous) {
        const dist = Math.hypot(px - previous.px, py - previous.py);
        if (dist > Math.max(W, H) * 0.62) move = true;
      }
      if (move) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      previous = { px, py };
    }

    ctx.shadowColor = hexToRgba(color, 0.22);
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();
  }

  function drawPoint(x, y, color, parsed, size) {
    const px = xToPx(x);
    const py = yToPx(y);
    if (px < -20 || px > W + 20 || py < -20 || py > H + 20) return;
    const radius = size || 5.5;
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.shadowColor = hexToRgba(color, 0.35);
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = getTheme().pointStroke;
    ctx.stroke();
    ctx.restore();
  }

  function drawRegionFill(row, color) {
    const parsed = row.parsed;
    if (!parsed || parsed.kind !== "region") return;
    const theme = getTheme();
    const cell = W > 900 ? 3.5 : 3;
    const mw = Math.max(2, Math.ceil(W / cell));
    const mh = Math.max(2, Math.ceil(H / cell));
    if (maskCanvas.width !== mw || maskCanvas.height !== mh) {
      maskCanvas.width = mw;
      maskCanvas.height = mh;
      maskCtx = maskCanvas.getContext("2d");
    }
    const image = maskCtx.createImageData(mw, mh);
    const rgb = hexToRgb(color);
    const alpha = theme.shadingAlpha;
    const data = image.data;
    const env = Object.assign({}, params);
    const sx = W / mw;
    const sy = H / mh;
    const holds = parsed.conditions.holds;

    for (let j = 0; j < mh; j += 1) {
      env.y = pxToY((j + 0.5) * sy);
      for (let i = 0; i < mw; i += 1) {
        env.x = pxToX((i + 0.5) * sx);
        if (holds(env)) {
          const offset = (j * mw + i) * 4;
          data[offset] = rgb[0];
          data[offset + 1] = rgb[1];
          data[offset + 2] = rgb[2];
          data[offset + 3] = alpha;
        }
      }
    }
    maskCtx.putImageData(image, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(maskCanvas, 0, 0, mw, mh, 0, 0, W, H);
    ctx.restore();
  }

  function hexToRgb(hex) {
    const value = hex.replace("#", "");
    return [
      parseInt(value.slice(0, 2), 16),
      parseInt(value.slice(2, 4), 16),
      parseInt(value.slice(4, 6), 16)
    ];
  }

  function drawComparisonContour(comp, restrictionHolds, color, dashed) {
    drawContour(
      { eval(env) { return comp.left.eval(env) - comp.right.eval(env); } },
      restrictionHolds,
      color,
      dashed
    );
  }

  function drawContour(fn, restrictionHolds, color, dashed) {
    const cell = W > 900 ? 4 : 4.5;
    const nx = Math.ceil(W / cell) + 1;
    const ny = Math.ceil(H / cell) + 1;
    const vals = new Float32Array(nx * ny);
    const env = Object.assign({}, params);

    for (let j = 0; j < ny; j += 1) {
      env.y = pxToY(j * cell);
      for (let i = 0; i < nx; i += 1) {
        env.x = pxToX(i * cell);
        vals[j * nx + i] = fn.eval(env);
      }
    }

    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (dashed) ctx.setLineDash([6, 6]);

    const points = { top: null, right: null, bottom: null, left: null };
    const pTL = { x: 0, y: 0 };
    const pTR = { x: 0, y: 0 };
    const pBR = { x: 0, y: 0 };
    const pBL = { x: 0, y: 0 };

    function interp(ax, ay, av, bx, by, bv) {
      const denominator = av - bv;
      const t = Math.abs(denominator) < 1e-15 ? 0.5 : av / denominator;
      return [ax + (bx - ax) * t, ay + (by - ay) * t];
    }

    function segment(a, b) {
      if (!a || !b) return;
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
    }

    for (let j = 0; j < ny - 1; j += 1) {
      const y0 = j * cell;
      const y1 = (j + 1) * cell;
      for (let i = 0; i < nx - 1; i += 1) {
        const x0 = i * cell;
        const x1 = (i + 1) * cell;
        pTL.x = x0; pTL.y = y0;
        pTR.x = x1; pTR.y = y0;
        pBR.x = x1; pBR.y = y1;
        pBL.x = x0; pBL.y = y1;
        const vTL = vals[j * nx + i];
        const vTR = vals[j * nx + i + 1];
        const vBR = vals[(j + 1) * nx + i + 1];
        const vBL = vals[(j + 1) * nx + i];
        if (!Number.isFinite(vTL) || !Number.isFinite(vTR) || !Number.isFinite(vBR) || !Number.isFinite(vBL)) continue;

        let inside = 0;
        if (vTL >= 0) inside |= 8;
        if (vTR >= 0) inside |= 4;
        if (vBR >= 0) inside |= 2;
        if (vBL >= 0) inside |= 1;
        if (inside === 0 || inside === 15) continue;

        if (restrictionHolds) {
          env.x = pxToX((x0 + x1) / 2);
          env.y = pxToY((y0 + y1) / 2);
          if (!restrictionHolds(env)) continue;
        }

        const top = vTL >= 0 !== vTR >= 0 ? interp(x0, y0, vTL, x1, y0, vTR) : null;
        const right = vTR >= 0 !== vBR >= 0 ? interp(x1, y0, vTR, x1, y1, vBR) : null;
        const bottom = vBL >= 0 !== vBR >= 0 ? interp(x0, y1, vBL, x1, y1, vBR) : null;
        const left = vTL >= 0 !== vBL >= 0 ? interp(x0, y0, vTL, x0, y1, vBL) : null;
        points.top = top; points.right = right; points.bottom = bottom; points.left = left;

        switch (inside) {
          case 1: segment(left, bottom); break;
          case 2: segment(bottom, right); break;
          case 3: segment(left, right); break;
          case 4: segment(top, right); break;
          case 5:
          case 10: {
            env.x = pxToX((x0 + x1) / 2);
            env.y = pxToY((y0 + y1) / 2);
            const centerInside = fn.eval(env) >= 0;
            if (inside === 5) {
              if (centerInside) {
                segment(left, top);
                segment(right, bottom);
              } else {
                segment(top, right);
                segment(left, bottom);
              }
            } else if (centerInside) {
              segment(top, right);
              segment(left, bottom);
            } else {
              segment(left, top);
              segment(right, bottom);
            }
            break;
          }
          case 6: segment(top, bottom); break;
          case 7: segment(top, left); break;
          case 8: segment(top, left); break;
          case 9: segment(top, bottom); break;
          case 11: segment(top, right); break;
          case 12: segment(left, right); break;
          case 13: segment(bottom, right); break;
          case 14: segment(left, bottom); break;
          default: break;
        }
      }
    }

    ctx.shadowColor = hexToRgba(color, 0.2);
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();
  }

  function roundedRect(context, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + w, y, x + w, y + h, radius);
    context.arcTo(x + w, y + h, x, y + h, radius);
    context.arcTo(x, y + h, x, y, radius);
    context.arcTo(x, y, x + w, y, radius);
    context.closePath();
  }

  function drawHover(theme) {
    if (!hoverScreen) return;
    const hx = hoverScreen.x;
    const hy = hoverScreen.y;
    if (hx < 0 || hy < 0 || hx > W || hy > H) return;
    const wx = pxToX(hx);
    const wy = pxToY(hy);

    ctx.save();
    ctx.strokeStyle = theme.cursor;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(hx, 0);
    ctx.lineTo(hx, H);
    ctx.moveTo(0, hy);
    ctx.lineTo(W, hy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Find the nearest explicit curve under the cursor and mark it.
    let nearest = null;
    const env = Object.assign({}, params);
    for (const row of rows) {
      if (!row.visible || !row.parsed || row.parsed.error || row.parsed.kind !== "explicit") continue;
      env.x = wx;
      delete env.y;
      const y = row.parsed.fn.eval(env);
      if (!Number.isFinite(y)) continue;
      if (row.parsed.restrictions) {
        env.y = y;
        if (!row.parsed.restrictions.holds(env)) continue;
      }
      const px = xToPx(wx);
      const py = yToPx(y);
      const dist = Math.hypot(px - hx, py - hy);
      if (dist < 26 && (!nearest || dist < nearest.dist)) {
        nearest = { row, x: wx, y, px, py, dist };
      }
    }

    if (nearest) {
      const color = colorFor(nearest.row);
      ctx.beginPath();
      ctx.arc(nearest.px, nearest.py, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(color, 0.16);
      ctx.fill();
      drawPoint(nearest.x, nearest.y, color, nearest.row.parsed, 5);
      const label = `(${formatCompact(nearest.x, 3)}, ${formatCompact(nearest.y, 3)})`;
      drawTooltip(label, nearest.px, nearest.py, theme);
    }
    ctx.restore();
  }

  function drawTooltip(text, px, py, theme) {
    ctx.font = '600 10.5px "Avenir Next", "Segoe UI", "PingFang SC", sans-serif';
    const textWidth = ctx.measureText(text).width;
    const width = textWidth + 18;
    const height = 25;
    let x = px + 12;
    let y = py - 35;
    if (x + width > W - 10) x = px - width - 12;
    if (y < 10) y = py + 15;
    x = Math.max(8, Math.min(W - width - 8, x));

    ctx.save();
    roundedRect(ctx, x, y, width, height, 9);
    ctx.fillStyle = theme.tooltipBg;
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = theme.tooltipText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + width / 2, y + height / 2 + 0.5);
    ctx.restore();
  }

  /* ─────────────────────────────────────────────────────────────
     Canvas interaction
     ───────────────────────────────────────────────────────────── */

  function updateHover(event) {
    const rect = dom.canvas.getBoundingClientRect();
    hoverScreen = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    const x = pxToX(hoverScreen.x);
    const y = pxToY(hoverScreen.y);
    setCoords(x, y);
    requestDraw();
  }

  function onPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dom.canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1) {
      dragLast = { x: event.clientX, y: event.clientY };
      pinchLastDistance = null;
      dom.canvas.classList.add("is-dragging");
    } else if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      pinchLastDistance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      dragLast = null;
    }
    hoverScreen = null;
    clearCoords();
    requestDraw();
    event.preventDefault();
  }

  function onPointerMove(event) {
    if (!pointers.has(event.pointerId)) {
      if (event.pointerType !== "touch") updateHover(event);
      return;
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const rect = dom.canvas.getBoundingClientRect();

    if (pointers.size === 1) {
      if (!dragLast) {
        dragLast = { x: event.clientX, y: event.clientY };
        return;
      }
      const dx = event.clientX - dragLast.x;
      const dy = event.clientY - dragLast.y;
      dragLast = { x: event.clientX, y: event.clientY };
      view.cx -= dx / view.scale;
      view.cy += dy / view.scale;
      requestDraw();
      scheduleSave();
      event.preventDefault();
      return;
    }

    if (pointers.size >= 2) {
      const pts = Array.from(pointers.values());
      const distance = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
      if (!pinchLastDistance) {
        pinchLastDistance = distance;
        return;
      }
      const factor = distance / pinchLastDistance;
      pinchLastDistance = distance;
      const wx = pxToX(midX);
      const wy = pxToY(midY);
      const nextScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale * factor));
      if (Math.abs(nextScale - view.scale) > 1e-9) {
        view.scale = nextScale;
        view.cx = wx - (midX - W / 2) / nextScale;
        view.cy = wy + (midY - H / 2) / nextScale;
        requestDraw();
        scheduleSave();
      }
      event.preventDefault();
    }
  }

  function onPointerEnd(event) {
    pointers.delete(event.pointerId);
    if (dom.canvas.hasPointerCapture && dom.canvas.hasPointerCapture(event.pointerId)) {
      dom.canvas.releasePointerCapture(event.pointerId);
    }
    if (pointers.size === 1) {
      const remaining = Array.from(pointers.values())[0];
      dragLast = { x: remaining.x, y: remaining.y };
      pinchLastDistance = null;
    } else if (pointers.size === 0) {
      dragLast = null;
      pinchLastDistance = null;
      dom.canvas.classList.remove("is-dragging");
    }
    if (event.pointerType !== "touch") {
      const rect = dom.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x >= 0 && y >= 0 && x <= W && y <= H) {
        hoverScreen = { x, y };
        updateHover(event);
      }
    }
  }

  function onWheel(event) {
    event.preventDefault();
    const rect = dom.canvas.getBoundingClientRect();
    const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 400 : 1;
    const factor = Math.exp(-event.deltaY * unit * 0.0014);
    zoomAt(factor, event.clientX - rect.left, event.clientY - rect.top);
  }

  /* ─────────────────────────────────────────────────────────────
     Gallery / export / share
     ───────────────────────────────────────────────────────────── */

  function renderGallery() {
    dom.galleryGrid.innerHTML = "";
    for (const preset of GALLERY) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "gallery-card";
      card.innerHTML = `
        <span class="gallery-thumb">${preset.thumb}</span>
        <span class="gallery-tag">${preset.tag}</span>
        <span class="gallery-title">${preset.title}</span>
        <span class="gallery-desc">${preset.desc}</span>
      `;
      card.addEventListener("click", () => loadPreset(preset));
      dom.galleryGrid.appendChild(card);
    }
  }

  function loadPreset(preset) {
    rows = preset.rows.map((row, index) => createRow(row.text, row.color == null ? index : row.color));
    params = {};
    pendingView = null;
    compileAll();
    rebuildRows();
    const base = computeDefaultScale();
    view.cx = 0;
    view.cy = preset.centerY || 0;
    view.scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, base * (preset.zoom || 1)));
    closeGallery();
    requestDraw();
    scheduleSave();
    showToast(`已载入「${preset.title}」`);
  }

  function openGallery() {
    dom.galleryModal.hidden = false;
    dom.closeGallery.focus();
  }

  function closeGallery() {
    dom.galleryModal.hidden = true;
    dom.galleryBtn.focus();
  }

  function exportPng() {
    requestDraw();
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
    dom.canvas.toBlob((blob) => {
      if (!blob) {
        showToast("导出没有成功，请再试一次");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `plotique-${stamp}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast("图像已导出为 PNG");
    }, "image/png");
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      /* Fall through to the legacy path. */
    }
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  async function share() {
    saveState();
    const encoded = encodeState(extractState());
    const url = `${location.origin}${location.pathname}${location.search}#s=${encoded}`;
    const ok = await copyText(url);
    if (ok) showToast("分享链接已复制，打开就能还原这张图");
    else {
      history.replaceState(null, "", `#s=${encoded}`);
      showToast("链接已生成，复制地址栏即可分享");
    }
  }

  /* ─────────────────────────────────────────────────────────────
     Theme / boot / events
     ───────────────────────────────────────────────────────────── */

  function applyTheme() {
    document.documentElement.dataset.theme = uiState.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", uiState.theme === "dark" ? "#0d1018" : "#0f1119");
  }

  function toggleTheme() {
    uiState.theme = uiState.theme === "dark" ? "light" : "dark";
    applyTheme();
    requestDraw();
    scheduleSave();
  }

  function setKeypadVisible(visible) {
    dom.keypad.hidden = !visible;
    dom.keypadToggle.setAttribute("aria-expanded", visible ? "true" : "false");
    dom.keypadToggle.title = visible ? "隐藏数学键盘" : "显示数学键盘";
  }

  function bindEvents() {
    dom.themeBtn.addEventListener("click", toggleTheme);
    dom.shareBtn.addEventListener("click", share);
    dom.exportBtn.addEventListener("click", exportPng);
    dom.galleryBtn.addEventListener("click", openGallery);
    dom.closeGallery.addEventListener("click", closeGallery);
    dom.galleryModal.addEventListener("click", (event) => {
      if (event.target === dom.galleryModal) closeGallery();
    });
    dom.addBtn.addEventListener("click", () => addRow());
    dom.zoomIn.addEventListener("click", () => zoomAt(1.25));
    dom.zoomOut.addEventListener("click", () => zoomAt(1 / 1.25));
    dom.resetView.addEventListener("click", () => {
      resetView();
      showToast("视图已复位");
    });
    dom.gridToggle.addEventListener("click", () => {
      uiState.showGrid = !uiState.showGrid;
      dom.gridToggle.setAttribute("aria-pressed", uiState.showGrid ? "true" : "false");
      requestDraw();
      scheduleSave();
    });
    dom.keypadToggle.addEventListener("click", () => setKeypadVisible(dom.keypad.hidden));

    dom.canvas.addEventListener("pointerdown", onPointerDown);
    dom.canvas.addEventListener("pointermove", onPointerMove);
    dom.canvas.addEventListener("pointerup", onPointerEnd);
    dom.canvas.addEventListener("pointercancel", onPointerEnd);
    dom.canvas.addEventListener("pointerleave", () => {
      if (!pointers.size) {
        hoverScreen = null;
        clearCoords();
        requestDraw();
      }
    });
    dom.canvas.addEventListener("wheel", onWheel, { passive: false });
    dom.canvas.addEventListener("dblclick", resetView);
    dom.canvas.addEventListener("contextmenu", (event) => event.preventDefault());

    dom.keypadGrid.addEventListener("mouseleave", () => {
      /* Kept for pointer focus return; insertion uses the remembered input. */
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (!dom.galleryModal.hidden) closeGallery();
        else if (activeRowId != null) {
          const active = dom.exprList.querySelector(`.expr-row[data-id="${activeRowId}"]`);
          if (active) {
            const input = active.querySelector(".expr-input");
            if (input) input.blur();
          }
        }
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveState();
        showToast("已保存到这台设备");
      }
    });

    document.addEventListener("selectionchange", () => {
      if (document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("expr-input")) rememberSelection();
    });

    window.addEventListener("beforeunload", saveState);
    window.addEventListener("resize", () => {
      resizeCanvas();
      scheduleSave();
    });

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(resizeCanvas);
      observer.observe(dom.stage);
    }

    const media = window.matchMedia("(max-width: 900px)");
    const applyInitialKeypadState = () => setKeypadVisible(!media.matches);
    applyInitialKeypadState();
    if (media.addEventListener) media.addEventListener("change", applyInitialKeypadState);
    else if (media.addListener) media.addListener(applyInitialKeypadState);
  }

  function buildKeypad() {
    dom.keypadGrid.innerHTML = "";
    for (const key of KEYPAD) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "key-btn";
      button.textContent = key.label;
      button.title = `插入 ${key.label}`;
      button.addEventListener("click", () => insertToken(key.insert, key.caret || 0));
      dom.keypadGrid.appendChild(button);
    }
  }

  function init() {
    [
      "app", "themeBtn", "shareBtn", "rowCount", "galleryBtn", "keypadToggle", "exprScroll", "exprList",
      "addBtn", "keypad", "keypadGrid", "stage", "graph", "exportBtn", "coords", "coordX", "coordY",
      "zoomIn", "zoomOut", "resetView", "gridToggle", "gestureHint", "toast", "galleryModal",
      "galleryTitle", "closeGallery", "galleryGrid"
    ].forEach((id) => { dom[id] = $(id); });
    dom.canvas = dom.graph;

    const loaded = readInitialState();
    if (loaded) applyLoadedState(loaded);
    else rows = makeDefaultRows();

    applyTheme();
    dom.gridToggle.setAttribute("aria-pressed", uiState.showGrid ? "true" : "false");
    dom.toast.textContent = "";

    buildKeypad();
    renderGallery();
    rebuildRows();
    compileAll();
    bindEvents();
    resizeCanvas();
    requestDraw();

    hintTimer = setTimeout(() => dom.gestureHint.classList.add("is-gone"), 6500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
