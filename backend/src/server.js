import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createStudyDatabase } from './db.js';
import { AppError, ErrorCategory, logEvent, logStructuredError } from '../../shared/logger.js';

const MAX_BODY_BYTES = 64 * 1024; // 64 KB cap

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.jfif': 'image/jpeg',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.webm': 'audio/webm',
};

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  res.end(payload);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        req.destroy();
        reject(
          new AppError(ErrorCategory.VALIDATION, 'Request body too large', {
            status: 413,
          })
        );
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(raw));
      } catch {
        reject(
          new AppError(ErrorCategory.VALIDATION, 'Malformed JSON request body', {
            status: 400,
          })
        );
      }
    });
    req.on('error', (err) => {
      reject(
        new AppError(ErrorCategory.NETWORK, 'Failed reading request stream', {
          status: 400,
          cause: err,
        })
      );
    });
  });
}

export function createApiServer({ dbPath, distDir } = {}) {
  const store = createStudyDatabase(dbPath);
  const resolvedDist = distDir
    ? path.resolve(distDir)
    : path.resolve(import.meta.dirname, '../../frontend/dist');

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = urlObj.pathname;
    const method = (req.method || 'GET').toUpperCase();

    try {
      // API Routes
      if (pathname === '/api/health' && method === 'GET') {
        return sendJson(res, 200, store.checkHealth());
      }

      if (pathname === '/api/state' && method === 'GET') {
        return sendJson(res, 200, store.getSnapshot());
      }

      if (pathname === '/api/migrate' && method === 'POST') {
        const body = await readJsonBody(req);
        const migrationKey = body?.migrationKey || 'legacy_v1_migration';
        const result = store.migrateLegacyPayload(migrationKey, body?.payload);
        return sendJson(res, 200, result);
      }

      let match;

      if ((match = /^\/api\/units\/([^/]+)\/completion$/.exec(pathname)) && method === 'PATCH') {
        const unitId = decodeURIComponent(match[1]);
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.setUnitCompletion(unitId, body?.completed));
      }

      if ((match = /^\/api\/units\/([^/]+)\/meta$/.exec(pathname)) && method === 'PATCH') {
        const unitId = decodeURIComponent(match[1]);
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.updateUnitMeta(unitId, body?.title, body?.topics));
      }

      if ((match = /^\/api\/extra-tasks\/([^/]+)\/completion$/.exec(pathname)) && method === 'PATCH') {
        const taskId = decodeURIComponent(match[1]);
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.setExtraTaskCompletion(taskId, body?.completed));
      }

      if (pathname === '/api/custom-tasks' && method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 201, store.addCustomTask(body));
      }

      if ((match = /^\/api\/custom-tasks\/([^/]+)\/completion$/.exec(pathname)) && method === 'PATCH') {
        const taskId = decodeURIComponent(match[1]);
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.setCustomTaskCompletion(taskId, body?.completed));
      }

      if ((match = /^\/api\/custom-tasks\/([^/]+)$/.exec(pathname)) && method === 'DELETE') {
        const taskId = decodeURIComponent(match[1]);
        return sendJson(res, 200, store.deleteCustomTask(taskId));
      }

      if (pathname === '/api/events' && method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 201, store.addCalendarEvent(body));
      }

      if ((match = /^\/api\/events\/([^/]+)$/.exec(pathname)) && method === 'PATCH') {
        const eventId = decodeURIComponent(match[1]);
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.updateCalendarEvent(eventId, body));
      }

      if ((match = /^\/api\/events\/([^/]+)$/.exec(pathname)) && method === 'DELETE') {
        const eventId = decodeURIComponent(match[1]);
        return sendJson(res, 200, store.deleteCalendarEvent(eventId));
      }

      if (pathname === '/api/self-care/entries' && method === 'PATCH') {
        const body = await readJsonBody(req);
        return sendJson(
          res,
          200,
          store.setHabitCompletion(body?.date, body?.habitId, body?.completed)
        );
      }

      if (pathname === '/api/self-care/habits' && method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 201, store.addHabit(body));
      }

      if ((match = /^\/api\/self-care\/habits\/([^/]+)$/.exec(pathname)) && method === 'PATCH') {
        const habitId = decodeURIComponent(match[1]);
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.renameHabit(habitId, body?.name));
      }

      if ((match = /^\/api\/self-care\/habits\/([^/]+)$/.exec(pathname)) && method === 'DELETE') {
        const habitId = decodeURIComponent(match[1]);
        return sendJson(res, 200, store.deleteHabit(habitId));
      }

      if (pathname === '/api/preferences' && method === 'PATCH') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.setPreference(body?.key, body?.value));
      }

      if (pathname === '/api/cycle/periods' && method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 201, store.upsertPeriodLog(body));
      }

      if ((match = /^\/api\/cycle\/periods\/([^/]+)$/.exec(pathname)) && method === 'DELETE') {
        const startDate = decodeURIComponent(match[1]);
        return sendJson(res, 200, store.deletePeriodLog(startDate));
      }

      if (pathname === '/api/cycle/daily' && method === 'PUT') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.setCycleDailyLog(body));
      }

      if (pathname === '/api/cycle/settings' && method === 'PATCH') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.updateCycleSettings(body));
      }

      if (pathname === '/api/focus/summary' && method === 'GET') {
        const range = urlObj.searchParams.get('range') || 'weekly';
        const date = urlObj.searchParams.get('date') || undefined;
        return sendJson(res, 200, store.getFocusSummary({ range, date }));
      }

      if (pathname === '/api/focus/settings' && (method === 'PUT' || method === 'PATCH')) {
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.updateFocusSettings(body));
      }

      if (pathname === '/api/focus/active-run' && method === 'PUT') {
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.upsertFocusActiveRun(body));
      }

      if (pathname === '/api/focus/active-run' && method === 'DELETE') {
        return sendJson(res, 200, store.clearFocusActiveRun());
      }

      if (pathname === '/api/focus/sessions' && method === 'POST') {
        const body = await readJsonBody(req);
        return sendJson(res, 201, store.recordFocusSession(body));
      }

      if ((match = /^\/api\/focus\/sessions\/([^/]+)$/.exec(pathname)) && method === 'DELETE') {
        const sessionId = decodeURIComponent(match[1]);
        return sendJson(res, 200, store.deleteFocusSession(sessionId));
      }

      if ((match = /^\/api\/focus\/garden\/([^/]+)$/.exec(pathname)) && method === 'PATCH') {
        const gardenId = decodeURIComponent(match[1]);
        const body = await readJsonBody(req);
        return sendJson(res, 200, store.updateFocusGardenItem(gardenId, body));
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, {
          error: { category: ErrorCategory.VALIDATION, message: 'Endpoint not found' },
        });
      }

      // Serve built static frontend in production when dist/ exists
      if ((method === 'GET' || method === 'HEAD') && fs.existsSync(resolvedDist)) {
        const cleanPath = pathname === '/' ? '/index.html' : pathname;
        const candidate = path.resolve(resolvedDist, `.${cleanPath}`);
        if (!candidate.startsWith(resolvedDist)) {
          return sendJson(res, 403, { error: { category: ErrorCategory.VALIDATION, message: 'Forbidden' } });
        }
        const targetFile = fs.existsSync(candidate) && fs.statSync(candidate).isFile()
          ? candidate
          : path.join(resolvedDist, 'index.html');
        const ext = path.extname(targetFile).toLowerCase();
        const mime = MIME_TYPES[ext] || 'application/octet-stream';
        const stat = fs.statSync(targetFile);
        const total = stat.size;
        const baseHeaders = {
          'Content-Type': mime,
          'Accept-Ranges': 'bytes',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'SAMEORIGIN',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
        };

        const rangeHeader = req.headers.range;
        if (rangeHeader && /^bytes=\d*-\d*$/.test(rangeHeader)) {
          const [rawStart, rawEnd] = rangeHeader.replace(/^bytes=/, '').split('-');
          let start = rawStart ? Number(rawStart) : 0;
          let end = rawEnd ? Number(rawEnd) : total - 1;
          if (!rawStart && rawEnd) {
            start = Math.max(0, total - Number(rawEnd));
            end = total - 1;
          }
          if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= total || end < start) {
            res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${total}` });
            res.end();
            return;
          }
          end = Math.min(end, total - 1);
          res.writeHead(206, {
            ...baseHeaders,
            'Content-Range': `bytes ${start}-${end}/${total}`,
            'Content-Length': String(end - start + 1),
          });
          if (method === 'HEAD') {
            res.end();
            return;
          }
          fs.createReadStream(targetFile, { start, end }).pipe(res);
          return;
        }

        res.writeHead(200, {
          ...baseHeaders,
          'Content-Length': String(total),
        });
        if (method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(targetFile).pipe(res);
        return;
      }

      return sendJson(res, 404, {
        error: { category: ErrorCategory.VALIDATION, message: 'Not found' },
      });
    } catch (err) {
      if (err instanceof AppError) {
        logStructuredError('api.request', err, { method, pathname });
        return sendJson(res, err.status, {
          error: { category: err.category, message: err.message },
        });
      }
      logStructuredError('api.unexpected', err, { method, pathname });
      return sendJson(res, 500, {
        error: {
          category: ErrorCategory.UNEXPECTED,
          message: 'Internal server error',
        },
      });
    }
  });

  return { server, store };
}

// Direct CLI entry point
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('server.js')) {
  const port = Number(process.env.PORT || 3001);
  const { server, store } = createApiServer();
  server.listen(port, '127.0.0.1', () => {
    logEvent('info', 'server.start', `LOCKED IN API server listening on http://127.0.0.1:${port}`);
    console.log(`LOCKED IN API server listening on http://127.0.0.1:${port}`);
  });
  const shutdown = () => {
    server.close(() => {
      store.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
