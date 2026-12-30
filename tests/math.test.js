"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const M = require("../math.js");

function near(actual, expected, epsilon = 1e-9) {
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} should be close to ${expected}`);
}

test("operator precedence and right-associative powers", () => {
  near(M.compile("2 + 3 * 4").eval({}), 14);
  near(M.compile("2^3^2").eval({}), 512);
  near(M.compile("-2^2").eval({}), -4);
});

test("implicit multiplication", () => {
  near(M.compile("2x").eval({ x: 3 }), 6);
  near(M.compile("(x + 1)(x - 1)").eval({ x: 3 }), 8);
  near(M.compile("xy").eval({ x: 2, y: 5 }), 10);
  near(M.compile("2π").eval({}), Math.PI * 2);
});

test("functions with and without parentheses", () => {
  near(M.compile("sin x").eval({ x: Math.PI / 2 }), 1);
  near(M.compile("sin 2x").eval({ x: Math.PI / 4 }), 1);
  near(M.compile("sin x cos x").eval({ x: Math.PI / 4 }), 0.5);
  near(M.compile("cos 3θ").eval({ theta: 0 }), 1);
  near(M.compile("√(9)").eval({}), 3);
  near(M.compile("min(3, 7) + log(100)").eval({}), 5);
});

test("constants, factorial and Euler's number", () => {
  near(M.compile("5!").eval({}), 120);
  near(M.compile("e^x").eval({ x: 2 }), Math.E ** 2);
  near(M.compile("pi").eval({}), Math.PI);
  assert.ok(Number.isNaN(M.compile("1.5!").eval({})));
});

test("relations are found only at the top level", () => {
  assert.deepEqual(M.splitRelations("x^2 + y^2 = 25"), {
    parts: ["x^2 + y^2", "25"],
    ops: ["="]
  });
  assert.deepEqual(M.splitRelations("0 < y <= x^2"), {
    parts: ["0", "y", "x^2"],
    ops: ["<", "<="]
  });
  assert.deepEqual(M.splitRelations("(cos t, sin t)"), {
    parts: ["(cos t, sin t)"],
    ops: []
  });
  assert.deepEqual(M.splitRelations("x = 1 = y"), {
    parts: ["x", "1", "y"],
    ops: ["=", "="]
  });
});

test("top-level splitting respects nested parentheses", () => {
  assert.deepEqual(M.splitTopLevel("sin(x + 1), max(1, y), 3", ","), [
    "sin(x + 1)",
    "max(1, y)",
    "3"
  ]);
});

test("unicode math is normalised", () => {
  near(M.compile("x² + y²").eval({ x: 3, y: 4 }), 25);
  near(M.compile("2π + θ").eval({ theta: 0 }), Math.PI * 2);
  assert.equal(M.normalize("a ≤ b ≥ c").replace(/\s+/g, " ").trim(), "a <= b >= c");
});

test("nested function calls and arguments", () => {
  near(M.compile("sin(cos(0))").eval({}), Math.sin(1));
  near(M.compile("e^(sin θ)").eval({ theta: Math.PI / 2 }), Math.E);
  near(M.compile("atan2(1, 1)").eval({}), Math.PI / 4);
});

test("malformed expressions raise readable errors", () => {
  assert.throws(() => M.compile("sin("), /缺少右括号/);
  assert.throws(() => M.compile("x + "), /需要一个数字、变量或表达式/);
  assert.throws(() => M.compile("foo(2)"), /不认识的函数/);
});
