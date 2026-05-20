// ── Helpers ──────────────────────────────────────────────────
async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function setStatus(ok) {
  const dot  = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  dot.className = 'status-dot ' + (ok ? 'ok' : 'err');
  text.textContent = ok ? 'Container healthy' : 'Unreachable';
}

// ── Health ────────────────────────────────────────────────────
async function fetchHealth() {
  const el = document.getElementById('healthOutput');
  try {
    const data = await apiFetch('/health');
    setStatus(data.status === 'ok');
    el.textContent = JSON.stringify(data, null, 2);
  } catch (e) {
    setStatus(false);
    el.textContent = 'Error: ' + e.message;
  }
}

// ── System info cards ────────────────────────────────────────
async function fetchInfo() {
  const grid = document.getElementById('infoGrid');
  try {
    const d = await apiFetch('/api/info');
    const cards = [
      { label: 'Hostname',    value: d.hostname,          sub: d.platform },
      { label: 'Node',        value: d.node_version,      sub: d.environment + ' mode' },
      { label: 'CPU Cores',   value: d.cpu_cores,         sub: 'virtual cores' },
      { label: 'Memory',      value: d.memory_mb.total + ' MB', sub: d.memory_mb.free + ' MB free' },
    ];
    grid.innerHTML = cards.map(c => `
      <div class="info-card">
        <div class="label">${c.label}</div>
        <div class="value">${c.value}</div>
        <div class="sub">${c.sub}</div>
      </div>
    `).join('');
  } catch (e) {
    grid.innerHTML = `<div class="info-card" style="color:#f85149">Failed to load: ${e.message}</div>`;
  }
}

// ── Tasks ─────────────────────────────────────────────────────
let tasks = [];

async function fetchTasks() {
  const list = document.getElementById('taskList');
  try {
    const data = await apiFetch('/api/tasks');
    tasks = data.tasks;
    renderTasks();
  } catch (e) {
    list.innerHTML = `<li class="task-empty" style="color:#f85149">Error loading tasks: ${e.message}</li>`;
  }
}

function renderTasks() {
  const list  = document.getElementById('taskList');
  const badge = document.getElementById('taskCount');
  badge.textContent = tasks.length + ' task' + (tasks.length !== 1 ? 's' : '');

  if (tasks.length === 0) {
    list.innerHTML = '<li class="task-empty">No tasks yet — add one above.</li>';
    return;
  }

  list.innerHTML = tasks.map(t => `
    <li class="task-item" data-id="${t.id}">
      <input type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTask(${t.id}, this.checked)" />
      <span class="task-title ${t.done ? 'done' : ''}">${escapeHtml(t.title)}</span>
      <span class="task-id">#${t.id}</span>
      <button class="btn-del" onclick="deleteTask(${t.id})" title="Delete">×</button>
    </li>
  `).join('');
}

async function toggleTask(id, done) {
  try {
    await apiFetch(`/api/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ done }),
    });
    const task = tasks.find(t => t.id === id);
    if (task) task.done = done;
    renderTasks();
  } catch (e) {
    alert('Failed to update task: ' + e.message);
    fetchTasks();
  }
}

async function deleteTask(id) {
  try {
    await apiFetch(`/api/tasks/${id}`, { method: 'DELETE' });
    tasks = tasks.filter(t => t.id !== id);
    renderTasks();
  } catch (e) {
    alert('Failed to delete task: ' + e.message);
  }
}

document.getElementById('addForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('newTaskInput');
  const title = input.value.trim();
  if (!title) return;
  try {
    const task = await apiFetch('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
    tasks.push(task);
    renderTasks();
    input.value = '';
  } catch (err) {
    alert('Failed to add task: ' + err.message);
  }
});

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ── Init ──────────────────────────────────────────────────────
fetchHealth();
fetchInfo();
fetchTasks();
setInterval(fetchHealth, 15000); // auto-refresh health every 15s
