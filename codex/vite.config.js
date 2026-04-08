import fs from 'node:fs/promises';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const staysFile = path.resolve(process.cwd(), 'data/saved-stays.json');

function repoStaysPlugin() {
  const handler = async (req, res) => {
    if (!req.url?.startsWith('/api/saved-stays')) return false;

    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'GET') {
      try {
        const raw = await fs.readFile(staysFile, 'utf8');
        res.end(raw);
      } catch {
        res.end('[]');
      }
      return true;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', async () => {
        try {
          const parsed = JSON.parse(body);
          if (!Array.isArray(parsed)) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Expected an array of stays.' }));
            return;
          }

          await fs.mkdir(path.dirname(staysFile), { recursive: true });
          await fs.writeFile(staysFile, JSON.stringify(parsed, null, 2));
          res.end(JSON.stringify({ ok: true, count: parsed.length }));
        } catch {
          res.statusCode = 400;
          res.end(JSON.stringify({ error: 'Invalid JSON payload.' }));
        }
      });
      return true;
    }

    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Method not allowed.' }));
    return true;
  };

  return {
    name: 'repo-saved-stays',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        handler(req, res).then((handled) => {
          if (!handled) next();
        });
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        handler(req, res).then((handled) => {
          if (!handled) next();
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), repoStaysPlugin()],
});
