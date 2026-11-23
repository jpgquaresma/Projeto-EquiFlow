import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 5173;
const DIST_DIR = path.join(__dirname, 'dist');
const DATA_FILE = path.join(__dirname, 'data', 'registrations.json');

// Ensure data folder exists
if (!fs.existsSync(path.join(__dirname, 'data'))) {
  fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.html': return 'text/html; charset=utf-8';
    case '.js': return 'application/javascript; charset=utf-8';
    case '.css': return 'text/css; charset=utf-8';
    case '.json': return 'application/json; charset=utf-8';
    case '.png': return 'image/png';
    case '.jpg':
    case '.jpeg': return 'image/jpeg';
    case '.svg': return 'image/svg+xml';
    case '.ico': return 'image/x-icon';
    case '.woff': return 'font/woff';
    case '.woff2': return 'font/woff2';
    default: return 'application/octet-stream';
  }
}

function readRegistrations() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.error('[Server] Erro ao ler registrations.json:', err);
  }
  return [];
}

function writeRegistrations(users) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(users, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('[Server] Erro ao gravar registrations.json:', err);
    return false;
  }
}

const server = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // ==========================================
  // API: CADASTROS & REGISTOS EM TEMPO REAL
  // ==========================================
  if (pathname === '/api/registrations') {
    if (req.method === 'GET') {
      const users = readRegistrations();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(users));
      return;
    }

    if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          const newUser = JSON.parse(body);
          if (!newUser || !newUser.id) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Dados inválidos' }));
            return;
          }

          const existing = readRegistrations();
          const filtered = existing.filter(u => u.id !== newUser.id && u.email?.toLowerCase() !== newUser.email?.toLowerCase());
          const updated = [newUser, ...filtered];
          writeRegistrations(updated);

          console.log(`[EquiFlow Live Server] 👥 Novo cadastro guardado com sucesso: ${newUser.name} (${newUser.role})`);
          console.log(`[EquiFlow Live Alert] 🚨 Notificação enviada para Gestor: +351 939 210 794 | Email: ${newUser.email}`);

          // Disparo automático de alerta push / webhook
          try {
            fetch('https://ntfy.sh/equiflow_gestor_939210794', {
              method: 'POST',
              headers: {
                'Title': `Novo Cadastro EquiFlow: ${newUser.name} (${newUser.role})`,
                'Priority': 'urgent',
                'Tags': 'horse,white_check_mark',
              },
              body: `Novo registo recebido!\nNome: ${newUser.name}\nFunção: ${newUser.role}\nTelemóvel: ${newUser.phone}\nLocalidade: ${newUser.city || newUser.region}\nEmail: ${newUser.email}\nValidação necessária em: http://localhost:5173/?admin`,
            }).catch(() => {});
          } catch {}

          res.writeHead(201, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true, count: updated.length, user: newUser }));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
      });
      return;
    }
  }

  // Update status: PUT /api/registrations/status
  if (pathname === '/api/registrations/status' && req.method === 'PUT') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const { userId, accessStatus } = JSON.parse(body);
        const existing = readRegistrations();
        const updated = existing.map(u => u.id === userId ? { ...u, accessStatus } : u);
        writeRegistrations(updated);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, count: updated.length }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // ==========================================
  // STATIC FILES (DIST) + SPA FALLBACK
  // ==========================================
  let relativePath = decodeURIComponent(pathname);
  if (relativePath === '/') relativePath = '/index.html';

  let filePath = path.join(DIST_DIR, relativePath);

  // Security check: ensure path is within DIST_DIR
  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Fallback to index.html for SPA client-side routing
      const indexHtmlPath = path.join(DIST_DIR, 'index.html');
      fs.readFile(indexHtmlPath, (readErr, content) => {
        if (readErr) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');
          return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(content);
      });
      return;
    }

    // Serve static asset
    const mime = getMimeType(filePath);
    res.writeHead(200, { 'Content-Type': mime });
    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[EquiFlow Live Server] 🚀 Servidor ativo e a responder em:`);
  console.log(`   ➜ Local:   http://localhost:${PORT}/`);
  console.log(`   ➜ Rede:    http://0.0.0.0:${PORT}/`);
  console.log(`   ➜ API:     http://localhost:${PORT}/api/registrations`);
});
