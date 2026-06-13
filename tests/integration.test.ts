import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { loadWasm, WasmLoadError } from '../tools/wasm-loader';

const CLI_PATH = resolve(__dirname, '..', 'tools', 'cli.ts');

function stripAnsi(str: string): string {
  return str.replace(/\x1B\[[0-9;]*[mK]/g, '');
}

function runCli(args: string[]): { stdout: string; stderr: string; exitCode: number } {
  const env = { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' };
  try {
    const output = execSync(`npx tsx ${CLI_PATH} ${args.join(' ')}`, {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
      env,
    });
    return { stdout: stripAnsi(output).trim(), stderr: '', exitCode: 0 };
  } catch (err: any) {
    return {
      stdout: stripAnsi(err.stdout || '').trim(),
      stderr: stripAnsi(err.stderr || '').trim(),
      exitCode: err.status ?? 1,
    };
  }
}

test('integration: wasm module loads and exports add', async () => {
  const wasm = await loadWasm();
  assert.equal(typeof wasm.add, 'function');
  assert.equal(wasm.add(100, 200), 300);
});

test('integration: cli basic addition', () => {
  const result = runCli(['3', '5']);
  assert.equal(result.exitCode, 0, `stderr: ${result.stderr}`);
  assert.equal(result.stdout, '8');
});

test('integration: cli negative numbers', () => {
  const result = runCli(['-10', '20']);
  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, '10');
});

test('integration: cli --version', () => {
  const result = runCli(['--version']);
  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /wasm-add v\d+\.\d+\.\d+/);
});

test('integration: cli --help', () => {
  const result = runCli(['--help']);
  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /Usage:/);
  assert.match(result.stdout, /wasm-add/);
});

test('integration: cli invalid argument (non-number)', () => {
  const result = runCli(['abc', '5']);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /not a valid integer/);
  assert.match(result.stderr, /abc/);
});

test('integration: cli too many arguments', () => {
  const result = runCli(['1', '2', '3']);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /expected 2 arguments, got 3/);
});

test('integration: cli out of i32 range', () => {
  const result = runCli(['999999999999999', '5']);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /out of i32 range/);
});

test('integration: wasm file not found error', async () => {
  await assert.rejects(
    async () => loadWasm('/nonexistent/path/add.wasm'),
    (err: any) => {
      assert.ok(err instanceof WasmLoadError);
      assert.match(err.message, /not found/);
      return true;
    }
  );
});
