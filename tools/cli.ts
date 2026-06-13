#!/usr/bin/env node
import { loadWasm, WasmLoadError } from './wasm-loader';
import type { AddFunction } from '../types/add';

const VERSION = '1.0.0';
const I32_MIN = -2147483648;
const I32_MAX = 2147483647;
const BENCH_ITERATIONS = 1_000_000;

function printHelp(): void {
  console.log(`wasm-add v${VERSION}
A minimal WebAssembly addition demo.

Usage:
  wasm-add <a> <b>      Add two 32-bit integers using WASM
  wasm-add --help       Show this help message
  wasm-add --version    Print version number
  wasm-add --bench      Run a performance benchmark (JS vs WASM)

Examples:
  wasm-add 3 5          # prints 8
  wasm-add -10 20       # prints 10

Note: Arguments must be valid 32-bit signed integers
      (range: ${I32_MIN} to ${I32_MAX}).`);
}

function printVersion(): void {
  console.log(`wasm-add v${VERSION}`);
}

function parseInteger(arg: string): number {
  if (!/^-?\d+$/.test(arg)) {
    throw new Error(`argument '${arg}' is not a valid integer`);
  }
  const num = Number(arg);
  if (!Number.isInteger(num)) {
    throw new Error(`argument '${arg}' is not a valid integer`);
  }
  if (num < I32_MIN || num > I32_MAX) {
    throw new Error(
      `argument '${arg}' is out of i32 range (must be between ${I32_MIN} and ${I32_MAX})`
    );
  }
  return num;
}

function jsAdd(a: number, b: number): number {
  return (a + b) | 0;
}

function runBench(addFn: AddFunction): void {
  console.log(`Running benchmark (${BENCH_ITERATIONS.toLocaleString()} iterations)...\n`);

  const a = 42;
  const b = 1337;

  const jsStart = performance.now();
  let jsResult = 0;
  for (let i = 0; i < BENCH_ITERATIONS; i++) {
    jsResult = jsAdd(a, b + i);
  }
  const jsEnd = performance.now();
  const jsMs = jsEnd - jsStart;

  const wasmStart = performance.now();
  let wasmResult = 0;
  for (let i = 0; i < BENCH_ITERATIONS; i++) {
    wasmResult = addFn(a, b + i);
  }
  const wasmEnd = performance.now();
  const wasmMs = wasmEnd - wasmStart;

  console.log(`JS native add:   ${jsMs.toFixed(2)} ms (result: ${jsResult})`);
  console.log(`WASM add call:   ${wasmMs.toFixed(2)} ms (result: ${wasmResult})`);

  const ratio = wasmMs / jsMs;
  if (ratio > 1) {
    console.log(`WASM is ${ratio.toFixed(2)}x slower than JS (call overhead dominates)`);
  } else {
    console.log(`WASM is ${(1 / ratio).toFixed(2)}x faster than JS`);
  }

  console.log('\nNote: For trivial operations like i32 addition, the JS-WASM boundary');
  console.log('      call overhead is the main cost, not the computation itself.');
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    printHelp();
    process.exit(1);
  }

  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  if (args.includes('--version') || args.includes('-v')) {
    printVersion();
    return;
  }

  if (args.includes('--bench')) {
    let wasmExports;
    try {
      wasmExports = await loadWasm();
    } catch (err) {
      if (err instanceof WasmLoadError) {
        console.error(`Error: ${err.message}`);
      } else {
        console.error('Unexpected error:', err);
      }
      process.exit(1);
    }
    runBench(wasmExports.add);
    return;
  }

  if (args.length !== 2) {
    console.error(`Error: expected 2 arguments, got ${args.length}.`);
    console.error('Usage: wasm-add <a> <b>');
    console.error('       wasm-add --help for more info');
    process.exit(1);
  }

  let a: number, b: number;
  try {
    a = parseInteger(args[0]);
    b = parseInteger(args[1]);
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }

  let wasmExports;
  try {
    wasmExports = await loadWasm();
  } catch (err) {
    if (err instanceof WasmLoadError) {
      console.error(`Error: ${err.message}`);
    } else {
      console.error('Unexpected error loading WASM:', err);
    }
    process.exit(1);
  }

  const result = wasmExports.add(a, b);
  console.log(result);
}

main().catch((err) => {
  console.error('Fatal error:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
