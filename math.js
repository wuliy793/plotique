/*
 * Plotique MathKit — a compact, dependency-free math expression engine.
 * Handles the syntax used by the graph rows:
 *   y = 2sin(2x)e^(-0.12x^2), x^2 + y^2 = 25, r = 4cos(3θ),
 *   (3cos t + cos 3t, 3sin t - sin 3t), y < x^2, a = 1 ...
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.MathKit = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const FUNCTIONS = new Set([
    "sin", "cos", "tan", "csc", "sec", "cot",
    "asin", "acos", "atan", "atan2", "arcsin", "arccos", "arctan",
    "sinh", "cosh", "tanh", "asinh", "acosh", "atanh",
    "sqrt", "cbrt", "abs", "ln", "log", "log2", "log10", "exp",
    "floor", "ceil", "round", "sign", "min", "max"
  ]);

  const ARITY = {
    atan2: 2, min: 2, max: 2
  };

  const CONSTANTS = {
    pi: Math.PI,
    tau: Math.PI * 2,
    e: Math.E
  };

  const SUPERSCRIPT = {
    "⁰": "^0", "¹": "^1", "²": "^2", "³": "^3", "⁴": "^4",
    "⁵": "^5", "⁶": "^6", "⁷": "^7", "⁸": "^8", "⁹": "^9"
  };

  function normalize(source) {
    let s = String(source == null ? "" : source);
    s = s.replace(/[−–—]/g, "-")
      .replace(/[×·∙]/g, "*")
      .replace(/÷/g, "/")
      .replace(/≤/g, " <= ")
      .replace(/≥/g, " >= ")
      .replace(/≠/g, " != ")
      .replace(/π/g, " pi ")
      .replace(/θ/g, " theta ")
      .replace(/√/g, " sqrt ")
      .replace(/∞/g, " Infinity ")
      .replace(/\*\*/g, "^");
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (ch) => SUPERSCRIPT[ch] + " ");
    s = s.replace(/==/g, "=");
    return s;
  }

  class MathSyntaxError extends Error {
    constructor(message, position) {
      super(message);
      this.name = "MathSyntaxError";
      this.position = position;
    }
  }

  function tokenize(source) {
    const s = source;
    const tokens = [];
    let i = 0;
    const n = s.length;

    function push(type, value, position) {
      tokens.push({ type, value, position });
    }

    while (i < n) {
      const ch = s[i];

      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }

      if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(s[i + 1] || ""))) {
        const rest = s.slice(i);
        const m = rest.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
        const raw = m[0];
        push("number", Number(raw), i);
        i += raw.length;
        continue;
      }

      if (/[A-Za-z]/.test(ch)) {
        let j = i + 1;
        while (j < n && /[A-Za-z]/.test(s[j])) j += 1;
        // A few function names end in digits (log2, log10, atan2); consume
        // those digits only when they form a known function name so that
        // ordinary implicit multiplication such as x2 stays x * 2.
        const letterPart = s.slice(i, j).toLowerCase();
        let k = j;
        while (k < n && /[0-9]/.test(s[k])) k += 1;
        if (k > j && FUNCTIONS.has(letterPart + s.slice(j, k))) {
          j = k;
        }
        const raw = s.slice(i, j);
        push("ident", raw.toLowerCase(), i);
        i = j;
        continue;
      }

      if ("+-*/^(),!".includes(ch)) {
        push("op", ch, i);
        i += 1;
        continue;
      }

      if (ch === "=" || ch === "<" || ch === ">") {
        // Relations are normally split off before tokenizing, but a stray one
        // gets a helpful message here rather than an "unknown character".
        throw new MathSyntaxError("这里应该是一个表达式，不需要比较符号", i);
      }

      throw new MathSyntaxError(`不认识的字符「${ch}」`, i);
    }

    tokens.push({ type: "eof", value: null, position: n });
    return tokens;
  }

  function parse(source) {
    const normalized = normalize(source);
    const tokens = tokenize(normalized);
    let pos = 0;

    function peek(offset) {
      return tokens[pos + (offset || 0)] || tokens[tokens.length - 1];
    }

    function isOp(token, value) {
      return token.type === "op" && token.value === value;
    }

    function consume() {
      const token = tokens[pos];
      pos += 1;
      return token;
    }

    function matchOp(value) {
      if (isOp(peek(), value)) {
        pos += 1;
        return true;
      }
      return false;
    }

    function fail(message, token) {
      const at = token ? token.position : (peek().position || 0);
      throw new MathSyntaxError(message, at);
    }

    function makeBinary(op, left, right) {
      return { type: "binary", op, left, right };
    }

    function parseExpression() {
      let node = parseTerm();
      while (isOp(peek(), "+") || isOp(peek(), "-")) {
        const op = consume().value;
        node = makeBinary(op, node, parseTerm());
      }
      return node;
    }

    function startsFactorial(token) {
      if (token.type === "number") return true;
      if (isOp(token, "(")) return true;
      if (token.type === "ident") return true;
      return false;
    }

    function startsVariableFactor(token) {
      // Used only inside unparenthesised function arguments (sin 2x).
      // A following function name ends the argument: sin x cos x = sin(x)cos(x).
      if (token.type === "number") return true;
      if (token.type === "ident") return !FUNCTIONS.has(token.value);
      return false;
    }

    function parseTerm() {
      let node = parseUnary();
      for (;;) {
        const token = peek();
        if (isOp(token, "*") || isOp(token, "/")) {
          const op = consume().value;
          node = makeBinary(op, node, parseUnary());
        } else if (startsFactorial(token)) {
          // Implicit multiplication: 2x, x(y+1), (x+1)(x-1), 2sin(x).
          node = makeBinary("*", node, parseUnary());
        } else {
          break;
        }
      }
      return node;
    }

    function parseUnary() {
      if (matchOp("+")) return parseUnary();
      if (matchOp("-")) return { type: "unary", op: "-", arg: parseUnary() };
      return parsePower();
    }

    function parsePower() {
      let node = parsePostfix();
      if (matchOp("^")) {
        // Right associative, and the exponent may be negative: 2^-3.
        node = makeBinary("^", node, parseUnary());
      }
      return node;
    }

    function parsePostfix() {
      let node = parseAtom();
      while (matchOp("!")) {
        node = { type: "factorial", arg: node };
      }
      return node;
    }

    function parseFunctionCall(name, token) {
      let args = [];
      if (matchOp("(")) {
        if (!isOp(peek(), ")")) {
          if (peek().type === "eof") fail(`函数 ${name} 缺少右括号`, token);
          args.push(parseExpression());
          while (matchOp(",")) args.push(parseExpression());
        }
        if (!matchOp(")")) fail(`函数 ${name} 缺少右括号`, token);
      } else {
        if (tokenAsArgumentEnd(peek())) {
          fail(`函数 ${name} 后面需要一个参数`, token);
        }
        // Function application binds to the next power, then also takes
        // attached variable/number factors: sin 2x, cos 3θ, sin x^2.
        let arg = parseUnary();
        while (startsVariableFactor(peek())) {
          arg = makeBinary("*", arg, parseUnary());
        }
        args = [arg];
      }

      const wanted = ARITY[name] || 1;
      if (args.length !== wanted) {
        fail(`函数 ${name} 需要 ${wanted} 个参数`, token);
      }
      return { type: "call", name, args };
    }

    function tokenAsArgumentEnd(token) {
      return !startsFactorial(token) && !isOp(token, "-") && !isOp(token, "+");
    }

    function makeIdentifier(name, token) {
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) {
        return { type: "constant", name, value: CONSTANTS[name] };
      }
      if (name === "theta") return { type: "variable", name: "theta" };
      if (name.length === 1) return { type: "variable", name };

      // "xy" is a friendly shorthand for x*y; "xy2" is not accepted because
      // digits in names would be ambiguous with repeated variables.
      if (/^[a-z]+$/.test(name)) {
        if (isOp(peek(), "(")) {
          fail(`不认识的函数「${name}」`, token);
        }
        let node = null;
        for (const letter of name) {
          let piece;
          if (Object.prototype.hasOwnProperty.call(CONSTANTS, letter)) {
            piece = { type: "constant", name: letter, value: CONSTANTS[letter] };
          } else {
            piece = { type: "variable", name: letter };
          }
          node = node ? makeBinary("*", node, piece) : piece;
        }
        return node;
      }
      fail(`不认识的写法「${name}」`, token);
    }

    function parseAtom() {
      const token = peek();

      if (token.type === "number") {
        consume();
        return { type: "number", value: token.value };
      }

      if (token.type === "ident") {
        consume();
        if (FUNCTIONS.has(token.value)) return parseFunctionCall(token.value, token);
        return makeIdentifier(token.value, token);
      }

      if (matchOp("(")) {
        const inner = parseExpression();
        if (!matchOp(")")) fail("缺少右括号", token);
        return inner;
      }

      if (isOp(token, ")")) {
        fail("这里多了一个右括号", token);
      }

      fail("这里需要一个数字、变量或表达式", token);
    }

    if (peek().type === "eof") {
      throw new MathSyntaxError("表达式是空的", 0);
    }

    const ast = parseExpression();
    if (peek().type !== "eof") {
      fail(`「${peek().type === "op" ? peek().value : peek().value}」附近有多余内容`, peek());
    }
    return ast;
  }

  function evaluate(node, env) {
    switch (node.type) {
      case "number":
        return node.value;
      case "constant":
        return node.value;
      case "variable": {
        const value = env ? env[node.name] : undefined;
        return value === undefined ? NaN : value;
      }
      case "unary":
        return -evaluate(node.arg, env);
      case "binary": {
        const a = evaluate(node.left, env);
        const b = evaluate(node.right, env);
        switch (node.op) {
          case "+": return a + b;
          case "-": return a - b;
          case "*": return a * b;
          case "/": return a / b;
          case "^": return Math.pow(a, b);
          default: return NaN;
        }
      }
      case "factorial": {
        const n = evaluate(node.arg, env);
        if (!Number.isFinite(n) || n < 0 || n > 170 || Math.floor(n) !== n) return NaN;
        let result = 1;
        for (let i = 2; i <= n; i += 1) result *= i;
        return result;
      }
      case "call": {
        const args = node.args.map((arg) => evaluate(arg, env));
        if (args.some((value) => Number.isNaN(value))) return NaN;
        return callFunction(node.name, args);
      }
      default:
        return NaN;
    }
  }

  function callFunction(name, args) {
    const x = args[0];
    const y = args[1];
    switch (name) {
      case "sin": return Math.sin(x);
      case "cos": return Math.cos(x);
      case "tan": return Math.tan(x);
      case "csc": return 1 / Math.sin(x);
      case "sec": return 1 / Math.cos(x);
      case "cot": return Math.cos(x) / Math.sin(x);
      case "asin": case "arcsin": return Math.asin(x);
      case "acos": case "arccos": return Math.acos(x);
      case "atan": case "arctan": return Math.atan(x);
      case "atan2": return Math.atan2(x, y);
      case "sinh": return Math.sinh(x);
      case "cosh": return Math.cosh(x);
      case "tanh": return Math.tanh(x);
      case "asinh": return Math.asinh(x);
      case "acosh": return Math.acosh(x);
      case "atanh": return Math.atanh(x);
      case "sqrt": return Math.sqrt(x);
      case "cbrt": return Math.cbrt(x);
      case "abs": return Math.abs(x);
      case "ln": return Math.log(x);
      case "log": case "log10": return Math.log10(x);
      case "log2": return Math.log2(x);
      case "exp": return Math.exp(x);
      case "floor": return Math.floor(x);
      case "ceil": return Math.ceil(x);
      case "round": return Math.round(x);
      case "sign": return Math.sign(x);
      case "min": return Math.min(x, y);
      case "max": return Math.max(x, y);
      default: return NaN;
    }
  }

  function collectVariables(node, target) {
    switch (node.type) {
      case "variable":
        target.add(node.name);
        break;
      case "unary":
        collectVariables(node.arg, target);
        break;
      case "factorial":
        collectVariables(node.arg, target);
        break;
      case "binary":
        collectVariables(node.left, target);
        collectVariables(node.right, target);
        break;
      case "call":
        for (const arg of node.args) collectVariables(arg, target);
        break;
      default:
        break;
    }
    return target;
  }

  function compile(source) {
    const ast = parse(source);
    const vars = collectVariables(ast, new Set());
    return {
      ast,
      vars,
      source,
      eval(env) {
        return evaluate(ast, env);
      }
    };
  }

  /** Split on a delimiter that is not nested inside (), [] or {}. */
  function splitTopLevel(input, delimiter) {
    const parts = [];
    let start = 0;
    let depthParen = 0;
    let depthBracket = 0;
    let depthBrace = 0;
    const s = String(input == null ? "" : input);
    for (let i = 0; i < s.length; i += 1) {
      const ch = s[i];
      if (ch === "(") depthParen += 1;
      else if (ch === ")") depthParen = Math.max(0, depthParen - 1);
      else if (ch === "[") depthBracket += 1;
      else if (ch === "]") depthBracket = Math.max(0, depthBracket - 1);
      else if (ch === "{") depthBrace += 1;
      else if (ch === "}") depthBrace = Math.max(0, depthBrace - 1);
      else if (ch === delimiter && depthParen === 0 && depthBracket === 0 && depthBrace === 0) {
        parts.push(s.slice(start, i).trim());
        start = i + 1;
      }
    }
    parts.push(s.slice(start).trim());
    return parts;
  }

  /**
   * Find top-level relations, ignoring anything inside parentheses.
   * Returns { parts: ["x^2 + y^2", "25"], ops: ["="] }.
   */
  function splitRelations(input) {
    const s = String(input == null ? "" : input);
    const parts = [];
    const ops = [];
    let start = 0;
    let depth = 0;
    for (let i = 0; i < s.length; i += 1) {
      const ch = s[i];
      if (ch === "(" || ch === "[" || ch === "{") depth += 1;
      else if (ch === ")" || ch === "]" || ch === "}") depth = Math.max(0, depth - 1);
      else if (depth === 0) {
        const opStart = i;
        let op = null;
        if (ch === "=" && s[i + 1] === "=") {
          op = "=";
          i += 1;
        } else if (ch === "=" || ch === "<" || ch === ">") {
          if (s[i + 1] === "=") {
            op = ch + "=";
            i += 1;
          } else {
            op = ch;
          }
        }
        if (op) {
          parts.push(s.slice(start, opStart).trim());
          ops.push(op);
          start = i + 1;
        }
      }
    }
    parts.push(s.slice(start).trim());
    return { parts, ops };
  }

  function stripOuterParens(input) {
    let s = String(input == null ? "" : input).trim();
    if (s[0] !== "(") return s;
    let depth = 0;
    for (let i = 0; i < s.length; i += 1) {
      if (s[i] === "(") depth += 1;
      else if (s[i] === ")") {
        depth -= 1;
        if (depth === 0) {
          if (i === s.length - 1) return s.slice(1, -1).trim();
          break;
        }
      }
    }
    return s;
  }

  function formatNumber(value, digits) {
    if (!Number.isFinite(value)) return "—";
    const d = digits == null ? 3 : digits;
    if (value === 0) return "0";
    const abs = Math.abs(value);
    if (abs >= 1e5 || abs < 1e-4) return value.toExponential(1);
    return Number(value.toFixed(d)).toString();
  }

  return {
    normalize,
    tokenize,
    parse,
    evaluate,
    compile,
    splitTopLevel,
    splitRelations,
    stripOuterParens,
    formatNumber,
    FUNCTIONS,
    CONSTANTS,
    MathSyntaxError
  };
});
