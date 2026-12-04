import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function localStudioSavePlugin(): Plugin {
  return {
    name: 'local-studio-save',
    configureServer(server) {
      server.middlewares.use('/api/studio-save', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });

        req.on('end', () => {
          try {
            const parsed = JSON.parse(body);
            const dataDir = path.resolve(__dirname, 'src/data');

            if (Array.isArray(parsed.articles)) {
              fs.writeFileSync(
                path.join(dataDir, 'articles.json'),
                JSON.stringify(parsed.articles, null, 2),
                'utf-8'
              );
            }

            if (Array.isArray(parsed.tools)) {
              fs.writeFileSync(
                path.join(dataDir, 'tools.json'),
                JSON.stringify(parsed.tools, null, 2),
                'utf-8'
              );
            }

            if (Array.isArray(parsed.notifications)) {
              fs.writeFileSync(
                path.join(dataDir, 'notifications.json'),
                JSON.stringify(parsed.notifications, null, 2),
                'utf-8'
              );
            }

            res.setHeader('Content-Type', 'application/json');
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
      });

      server.middlewares.use('/api/studio-upload', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });

        req.on('end', () => {
          try {
            const { fileName, base64Data } = JSON.parse(body);
            if (!base64Data || typeof base64Data !== 'string') {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Missing image data' }));
              return;
            }

            const matches = base64Data.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
            if (!matches) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Invalid base64 image' }));
              return;
            }

            const mimeSub = matches[1].split('/')[1]?.replace('+xml', '') || 'png';
            const extMap: Record<string, string> = {
              jpeg: 'jpg',
              jpg: 'jpg',
              png: 'png',
              webp: 'webp',
              gif: 'gif',
              svg: 'svg',
            };
            const ext = extMap[mimeSub.toLowerCase()] || 'png';

            const safeBase =
              String(fileName || 'image')
                .replace(/\.[^/.]+$/, '')
                .toLowerCase()
                .replace(/[^a-z0-9-_]/g, '-')
                .replace(/-+/g, '-') || 'image';

            const finalName = `${safeBase}-${Date.now()}.${ext}`;
            const uploadsDir = path.resolve(__dirname, 'public/uploads');
            fs.mkdirSync(uploadsDir, { recursive: true });

            const buffer = Buffer.from(matches[2], 'base64');
            fs.writeFileSync(path.join(uploadsDir, finalName), buffer);

            res.setHeader('Content-Type', 'application/json');
            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, url: `/uploads/${finalName}` }));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localStudioSavePlugin()],
});