const express = require('express');
const os = require('os');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const APP_NAME = process.env.APP_NAME || 'DockerApp';
const ENVIRONMENT = process.env.NODE_ENV || 'development';

// ── Middleware ────────────────────────────────────────────────
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Simple request logger
app.use((req, res, next) => {
  const ts = new Date().toISOString();
  console.log(`[${ts}] ${req.method} ${req.path}`);
  next();
});

// Track server start time for uptime calculation
const startTime = Date.now();

// In-memory store for the demo task API
const tasks = [
  { id: 1, title: 'Write Dockerfile', done: true },
  { id: 2, title: 'Build Docker image', done: true },
  { id: 3, title: 'Run container with port mapping', done: false },
  { id: 4, title: 'Test health endpoint', done: false },
  { id: 5, title: 'Submit project screenshots', done: false },
];
let nextId = 6;

// ── Routes ────────────────────────────────────────────────────

// Health check — used by Docker / orchestration tools
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime_seconds: Math.floor((Date.now() - startTime) / 1000),
    environment: ENVIRONMENT,
    timestamp: new Date().toISOString(),
  });
});

// System info endpoint
app.get('/api/info', (req, res) => {
  res.json({
    app: APP_NAME,
    version: '1.0.0',
    environment: ENVIRONMENT,
    node_version: process.version,
    hostname: os.hostname(),
    platform: os.platform(),
    memory_mb: {
      total: Math.round(os.totalmem() / 1024 / 1024),
      free: Math.round(os.freemem() / 1024 / 1024),
    },
    cpu_cores: os.cpus().length,
  });
});

// Tasks CRUD API
app.get('/api/tasks', (req, res) => {
  res.json({ count: tasks.length, tasks });
});

app.post('/api/tasks', (req, res) => {
  const { title } = req.body;
  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'title is required' });
  }
  const task = { id: nextId++, title: title.trim(), done: false };
  tasks.push(task);
  res.status(201).json(task);
});

app.patch('/api/tasks/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const task = tasks.find(t => t.id === id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (typeof req.body.done === 'boolean') task.done = req.body.done;
  if (req.body.title) task.title = req.body.title.trim();
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const idx = tasks.findIndex(t => t.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Task not found' });
  tasks.splice(idx, 1);
  res.json({ deleted: id });
});

// Catch-all → serve the SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ ${APP_NAME} running in ${ENVIRONMENT} mode`);
  console.log(`   → http://localhost:${PORT}`);
  console.log(`   → http://localhost:${PORT}/health`);
  console.log(`   → http://localhost:${PORT}/api/info`);
  console.log(`   → http://localhost:${PORT}/api/tasks`);
});
