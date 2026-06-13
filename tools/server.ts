import { createServer, IncomingMessage, ServerResponse } from 'http';
import { URL } from 'url';
import { loadWasm, WasmLoadError } from './wasm-loader';

const PORT = Number(process.env.PORT) || 3000;
const I32_MIN = -2147483648;
const I32_MAX = 2147483647;

function parseInteger(val: string | null): number | null {
  if (val === null) return null;
  if (!/^-?\d+$/.test(val)) return null;
  const num = Number(val);
  if (!Number.isInteger(num)) return null;
  if (num < I32_MIN || num > I32_MAX) return null;
  return num;
}

function sendJson(res: ServerResponse, statusCode: number, data: object): void {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

async function startServer(): Promise<void> {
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

  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    if (!req.url) {
      sendJson(res, 400, { error: 'Bad Request' });
      return;
    }

    try {
      const url = new URL(req.url, `http://localhost:${PORT}`);

      if (req.method === 'GET' && url.pathname === '/add') {
        const aStr = url.searchParams.get('a');
        const bStr = url.searchParams.get('b');

        if (aStr === null || bStr === null) {
          sendJson(res, 400, {
            error: 'Missing query parameters. Usage: GET /add?a=<number>&b=<number>',
          });
          return;
        }

        const a = parseInteger(aStr);
        const b = parseInteger(bStr);

        if (a === null) {
          sendJson(res, 400, {
            error: `'a' is not a valid i32 integer ('${aStr}')`,
          });
          return;
        }
        if (b === null) {
          sendJson(res, 400, {
            error: `'b' is not a valid i32 integer ('${bStr}')`,
          });
          return;
        }

        const result = wasmExports.add(a, b);
        sendJson(res, 200, { result, a, b });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/health') {
        sendJson(res, 200, { status: 'ok', wasm: true });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/') {
        sendJson(res, 200, {
          endpoints: {
            '/add': 'GET /add?a=<i32>&b=<i32> - Add two numbers using WASM',
            '/health': 'GET /health - Health check',
          },
        });
        return;
      }

      sendJson(res, 404, { error: 'Not Found' });
    } catch (err) {
      sendJson(res, 500, {
        error: 'Internal Server Error',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  });

  server.listen(PORT, () => {
    console.log(`wasm-add server running on http://localhost:${PORT}`);
    console.log(`  GET /add?a=3&b=5  ->  {"result":8}`);
    console.log(`  GET /health       ->  health check`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
