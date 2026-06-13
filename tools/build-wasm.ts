import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import wabt from 'wabt';

const WAT_PATH = resolve(__dirname, '..', 'src', 'add.wat');
const WASM_OUT_PATH = resolve(__dirname, '..', 'dist', 'add.wasm');

async function build() {
  console.log(`[build:wasm] Compiling ${WAT_PATH} ...`);

  if (!existsSync(WAT_PATH)) {
    console.error(`Error: WAT source file not found at ${WAT_PATH}`);
    process.exit(1);
  }

  const watSource = readFileSync(WAT_PATH, 'utf-8');

  try {
    const wabtModule = await wabt();
    const parsedModule = wabtModule.parseWat('add.wat', watSource);
    const binary = parsedModule.toBinary({ log: false });

    const outDir = dirname(WASM_OUT_PATH);
    if (!existsSync(outDir)) {
      mkdirSync(outDir, { recursive: true });
    }

    writeFileSync(WASM_OUT_PATH, binary.buffer);
    console.log(`[build:wasm] Output: ${WASM_OUT_PATH} (${binary.buffer.byteLength} bytes)`);
    console.log('[build:wasm] Done.');
  } catch (err) {
    console.error('Error compiling WAT to WASM:');
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}

build();
