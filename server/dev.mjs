import http from 'node:http';
import { createServer as createViteServer } from 'vite';
import { handleBridge, resolveBackendConfig } from './bridge.mjs';
import { ensureEngines } from './engines.mjs';

const port = Number(process.env.FRONTEND_PORT ?? 8694);
const engines = await ensureEngines();
const config = resolveBackendConfig();
const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });

const server = http.createServer((req, res) => {
  handleBridge(req, res, config)
    .then((handled) => {
      if (handled) return;
      vite.middlewares(req, res, (error) => {
        if (error && !res.headersSent) {
          res.statusCode = 500;
          res.end(String(error));
        }
      });
    })
    .catch((error) => {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end(String(error));
      }
    });
});

function shutdown() {
  engines.stop();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 500).unref();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

server.listen(port, '127.0.0.1', () => {
  console.log(`SuperCharm-Frontend dev server: http://127.0.0.1:${port}`);
  console.log(`backend daemon: ${config.host}:${config.port}; client exe: ${config.exe}`);
});
