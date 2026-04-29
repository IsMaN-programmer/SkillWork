import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'local-db.json');

// Middleware
app.use(cors());
app.use(express.json());

function ensureDbFile() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ users: [] }, null, 2), 'utf8');
  }
}

function readDb() {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users)) {
      return { users: [] };
    }
    return parsed;
  } catch {
    return { users: [] };
  }
}

function writeDb(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function toPublicUser(user) {
  return {
    id: user.id,
    email: user.email,
    createdAt: user.createdAt,
  };
}

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Local backend server is running' });
});

app.get('/api/test', (req, res) => {
  res.json({ message: 'Test endpoint working', timestamp: new Date().toISOString() });
});

app.post('/api/local-auth/register', (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).json({ ok: false, error: 'Email и пароль обязательны.' });
  }

  const db = readDb();
  const exists = db.users.some((user) => user.email === email);
  if (exists) {
    return res.status(409).json({ ok: false, error: 'Пользователь уже существует.' });
  }

  const created = {
    id: randomUUID(),
    email,
    password,
    createdAt: new Date().toISOString(),
  };

  db.users.push(created);
  writeDb(db);
  return res.status(201).json({ ok: true, user: toPublicUser(created) });
});

app.post('/api/local-auth/login', (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).json({ ok: false, error: 'Email и пароль обязательны.' });
  }

  const db = readDb();
  const found = db.users.find((user) => user.email === email && user.password === password);

  if (!found) {
    return res.status(401).json({ ok: false, error: 'Неверный email или пароль.' });
  }

  return res.json({ ok: true, user: toPublicUser(found) });
});

app.get('/api/local-auth/users', (req, res) => {
  const db = readDb();
  res.json({ ok: true, users: db.users.map(toPublicUser) });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
});
