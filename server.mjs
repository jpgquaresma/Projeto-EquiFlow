import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildStoredUser,
  createRegistrationsHandler,
  normalizeEmail,
  sortUsersNewestFirst,
} from './api/registrations.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.html':
      return 'text/html; charset=utf-8';
    case '.js':
      return 'application/javascript; charset=utf-8';
    case '.css':
      return 'text/css; charset=utf-8';
    case '.json':
      return 'application/json; charset=utf-8';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.svg':
      return 'image/svg+xml';
    case '.ico':
      return 'image/x-icon';
    case '.woff':
      return 'font/woff';
    case '.woff2':
      return 'font/woff2';
    default:
      return 'application/octet-stream';
  }
}

export function createFileStore(dataFilePath) {
  let writeChain = Promise.resolve();

  function enqueue(fn) {
    const run = writeChain.then(fn, fn);
    writeChain = run.catch(() => {});
    return run;
  }

  function readStateSync() {
    if (!fs.existsSync(dataFilePath)) {
      return { initialized: false, deletedIds: [], users: [] };
    }
    const raw = fs.readFileSync(dataFilePath, 'utf-8');
    if (!raw.trim()) {
      return { initialized: false, deletedIds: [], users: [] };
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return {
        initialized: parsed.length > 0,
        deletedIds: [],
        users: sortUsersNewestFirst(parsed),
      };
    }
    const users = Array.isArray(parsed?.users) ? parsed.users : [];
    const deletedIds = Array.isArray(parsed?.deletedIds) ? parsed.deletedIds : [];
    return {
      initialized: Boolean(parsed?.initialized) || users.length > 0 || deletedIds.length > 0,
      deletedIds,
      users: sortUsersNewestFirst(users),
    };
  }

  function writeStateSync(state) {
    const dir = path.dirname(dataFilePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpFile = `${dataFilePath}.${process.pid}.${Date.now()}.tmp`;
    const payload = JSON.stringify(
      {
        initialized: true,
        deletedIds: state.deletedIds || [],
        users: sortUsersNewestFirst(state.users || []),
      },
      null,
      2
    );
    fs.writeFileSync(tmpFile, payload, 'utf-8');
    fs.renameSync(tmpFile, dataFilePath);
  }

  return {
    backend: 'file',
    async list() {
      return enqueue(() => readStateSync());
    },
    async upsert(incoming, options = {}) {
      return enqueue(() => {
        const state = readStateSync();
        const emailNorm = normalizeEmail(incoming.email);
        const existing = state.users.find(
          (u) => u.id === incoming.id || (emailNorm && normalizeEmail(u.email) === emailNorm)
        );
        const nowIso = new Date().toISOString();
        const storedUser = buildStoredUser(incoming, existing, nowIso, options);

        const filtered = state.users.filter(
          (u) => u.id !== storedUser.id && !(emailNorm && normalizeEmail(u.email) === emailNorm)
        );
        const nextDeleted = state.deletedIds.filter((d) => d !== storedUser.id);
        writeStateSync({
          initialized: true,
          deletedIds: nextDeleted,
          users: [storedUser, ...filtered],
        });
        return { created: !existing, user: storedUser };
      });
    },
    async updateMany(userIds, patch) {
      return enqueue(() => {
        const state = readStateSync();
        const targetSet = new Set(userIds);
        const nowIso = new Date().toISOString();
        const updated = [];
        const nextUsers = state.users.map((u) => {
          if (!targetSet.has(u.id)) return u;
          const nextUser = {
            ...u,
            ...patch,
            id: u.id,
            createdAtIso: u.createdAtIso || nowIso,
            updatedAtIso: nowIso,
          };
          updated.push(nextUser);
          return nextUser;
        });

        if (updated.length > 0) {
          writeStateSync({
            initialized: true,
            deletedIds: state.deletedIds,
            users: nextUsers,
          });
        }
        return { updated };
      });
    },
    async remove(id) {
      return enqueue(() => {
        const state = readStateSync();
        const filtered = state.users.filter((u) => u.id !== id);
        const removed = filtered.length !== state.users.length;
        const nextDeleted = state.deletedIds.includes(id)
          ? state.deletedIds
          : [...state.deletedIds, id];
        writeStateSync({
          initialized: true,
          deletedIds: nextDeleted,
          users: filtered,
        });
        return { removed };
      });
    },
  };
}

export function createServerHandler({
  dataFile,
  distDir = path.join(__dirname, 'dist'),
  env = process.env,
  fetchImpl = globalThis.fetch,
  notify = true,
} = {}) {
  const resolvedDataFile = dataFile
    ? path.resolve(dataFile)
    : env.REGISTRATIONS_DATA_FILE
    ? path.resolve(env.REGISTRATIONS_DATA_FILE)
    : path.join(__dirname, 'data', 'registrations.json');
  const resolvedDist = path.resolve(distDir);
  const fileStore = createFileStore(resolvedDataFile);
  const registrationsHandler = createRegistrationsHandler({
    store: fileStore,
    env,
    fetchImpl,
    notify,
  });

  return async function handleRequest(req, res) {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers?.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;

    if (pathname === '/api/registrations' || pathname === '/api/registrations/status') {
      await registrationsHandler(req, res);
      return;
    }

    if (pathname.startsWith('/api/')) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      res.setHeader('Pragma', 'no-cache');
      res.end(JSON.stringify({ error: 'API route not found' }));
      return;
    }

    // Static files (dist) + SPA fallback
    let relativePath = '/';
    try {
      relativePath = decodeURIComponent(pathname);
    } catch {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Bad Request');
      return;
    }
    if (relativePath === '/') relativePath = '/index.html';

    const filePath = path.resolve(path.join(resolvedDist, relativePath));
    if (filePath !== resolvedDist && !filePath.startsWith(resolvedDist + path.sep)) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }

    await new Promise((resolve) => {
      fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
          const indexHtmlPath = path.join(resolvedDist, 'index.html');
          fs.readFile(indexHtmlPath, (readErr, content) => {
            if (readErr) {
              res.statusCode = 404;
              res.setHeader('Content-Type', 'text/plain; charset=utf-8');
              res.end('Not Found');
              resolve();
              return;
            }
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(content);
            resolve();
          });
          return;
        }

        const mime = getMimeType(filePath);
        res.statusCode = 200;
        res.setHeader('Content-Type', mime);
        if (relativePath === '/sw.js') {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
        const stream = fs.createReadStream(filePath);
        stream.on('end', resolve);
        stream.on('error', () => {
          res.statusCode = 500;
          res.end('Read Error');
          resolve();
        });
        stream.pipe(res);
      });
    });
  };
}

export function createEquiFlowServer(options = {}) {
  const handleRequest = createServerHandler(options);
  return http.createServer(handleRequest);
}

const isMainEntry =
  typeof process.argv[1] === 'string' && path.resolve(process.argv[1]) === __filename;

if (isMainEntry) {
  const PORT = Number(process.env.PORT) || 5173;
  const DATA_FILE = process.env.REGISTRATIONS_DATA_FILE
    ? path.resolve(process.env.REGISTRATIONS_DATA_FILE)
    : path.join(__dirname, 'data', 'registrations.json');
  const server = createEquiFlowServer({ dataFile: DATA_FILE, env: process.env });

  server.listen(PORT, '0.0.0.0', () => {
    const addr = server.address();
    const actualPort = typeof addr === 'object' && addr ? addr.port : PORT;
    console.log(`[EquiFlow Live Server] Servidor ativo em http://localhost:${actualPort}/`);
    console.log(`   API: http://localhost:${actualPort}/api/registrations`);
    console.log(`   Data: ${DATA_FILE}`);
  });
}
