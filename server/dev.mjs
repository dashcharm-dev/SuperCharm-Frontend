import http from 'node:http';
import { createServer as createViteServer } from 'vite';
import { handleShow } from './show.mjs';

const port = 8888;

const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });

const server = http.createServer((req, res) => {
  handleShow(req, res)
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
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 500).unref();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);

server.listen(port, '127.0.0.1', () => {
  console.log(`SuperCharm-Frontend dev server: http://127.0.0.1:${port}`);
});
