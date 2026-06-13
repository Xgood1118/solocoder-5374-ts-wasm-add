import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadWasm } from '../tools/wasm-loader';

test('wasm add: basic addition', async () => {
  const wasm = await loadWasm();
  assert.equal(wasm.add(3, 5), 8);
  assert.equal(wasm.add(10, 20), 30);
  assert.equal(wasm.add(0, 0), 0);
});

test('wasm add: negative numbers', async () => {
  const wasm = await loadWasm();
  assert.equal(wasm.add(-1, 1), 0);
  assert.equal(wasm.add(-10, -20), -30);
  assert.equal(wasm.add(-5, 3), -2);
});

test('wasm add: zero', async () => {
  const wasm = await loadWasm();
  assert.equal(wasm.add(0, 42), 42);
  assert.equal(wasm.add(42, 0), 42);
  assert.equal(wasm.add(0, 0), 0);
  assert.equal(wasm.add(-0, 0), 0);
});

test('wasm add: i32 boundary values', async () => {
  const wasm = await loadWasm();
  const INT32_MAX = 2147483647;
  const INT32_MIN = -2147483648;

  assert.equal(wasm.add(INT32_MAX, 0), INT32_MAX);
  assert.equal(wasm.add(INT32_MIN, 0), INT32_MIN);

  assert.equal(wasm.add(INT32_MAX, -1), INT32_MAX - 1);
  assert.equal(wasm.add(INT32_MIN, 1), INT32_MIN + 1);
});

test('wasm add: function type check', async () => {
  const wasm = await loadWasm();
  assert.equal(typeof wasm.add, 'function');
});
