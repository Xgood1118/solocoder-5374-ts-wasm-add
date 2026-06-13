import { readFile } from 'fs/promises';
import { resolve } from 'path';
import type { AddWasmExports } from '../types/add';

const WASM_PATH = resolve(__dirname, '..', 'dist', 'add.wasm');

export class WasmLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WasmLoadError';
  }
}

export async function loadWasm(wasmPath: string = WASM_PATH): Promise<AddWasmExports> {
  let bytes: Uint8Array;
  try {
    bytes = await readFile(wasmPath);
  } catch (err) {
    throw new WasmLoadError(
      `WASM file not found at '${wasmPath}'. Run 'npm run build:wasm' first.`
    );
  }

  let result: WebAssembly.WebAssemblyInstantiatedSource;
  try {
    result = await WebAssembly.instantiate(bytes, {});
  } catch (err) {
    throw new WasmLoadError(
      `Failed to instantiate WASM module: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  const exports = result.instance.exports as AddWasmExports;

  if (typeof exports.add !== 'function') {
    throw new WasmLoadError('WASM module does not export an "add" function.');
  }

  return exports;
}
