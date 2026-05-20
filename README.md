# 🐳 Docker Task Manager

**Intermediate-level Docker project** — A full-stack Node.js web application containerized with a production-grade Dockerfile, multi-stage builds, health checks, a non-root user, and Docker Compose orchestration.

---

## Project Structure

```
myapp/
├── src/
│   └── server.js          # Express REST API (6 endpoints)
├── public/
│   ├── index.html         # Dashboard UI
│   ├── css/style.css      # Styles
│   └── js/app.js          # Frontend JS (fetch API)
├── scripts/
│   └── run.sh             # Helper commands
├── Dockerfile             # Multi-stage production build
├── docker-compose.yml     # Compose orchestration
├── .dockerignore          # Files excluded from image
├── package.json
└── README.md
```

---

## Quick Start

### Option A — Docker (single container)

```bash
# 1. Build the image
docker build -t task-app:1.0.0 .

# 2. Run the container
docker run -d \
  --name task_app \
  -p 8080:3000 \
  --env NODE_ENV=production \
  task-app:1.0.0

# 3. Open in browser
open http://localhost:8080
```

### Option B — Docker Compose (recommended)

```bash
docker compose up --build -d
open http://localhost:8080
```

### Option C — Helper script

```bash
bash scripts/run.sh build
bash scripts/run.sh run
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check — uptime, environment, timestamp |
| GET | `/api/info` | Container system info (hostname, node version, memory, CPU) |
| GET | `/api/tasks` | List all tasks |
| POST | `/api/tasks` | Create a task `{"title": "..."}` |
| PATCH | `/api/tasks/:id` | Update task `{"done": true}` or `{"title": "..."}` |
| DELETE | `/api/tasks/:id` | Delete a task |

### Example API calls

```bash
# Health check
curl http://localhost:8080/health

# Get all tasks
curl http://localhost:8080/api/tasks

# Create a task
curl -X POST http://localhost:8080/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title": "My new task"}'

# Mark task 1 as done
curl -X PATCH http://localhost:8080/api/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"done": true}'

# Delete task 3
curl -X DELETE http://localhost:8080/api/tasks/3
```

---

## Dockerfile Explained

```dockerfile
# Stage 1 — deps
FROM node:18-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
```
**Why two stages?** The `deps` stage installs packages. The `final` stage copies only the result — no npm cache, no dev tools. This keeps the final image lean and avoids shipping unnecessary files.

```dockerfile
# Stage 2 — final
FROM node:18-alpine AS final
```
Starting from the same base image ensures a consistent runtime environment (`alpine` = minimal Linux, ~5 MB).

```dockerfile
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
```
**Non-root user.** By default Docker containers run as root, which is a security risk. This creates a limited user that only has access to the `/app` directory.

```dockerfile
COPY --from=deps /app/node_modules ./node_modules
COPY src/ ./src/
COPY public/ ./public/
```
Copies are ordered from least-changing to most-changing, maximising Docker's layer cache. `node_modules` rarely changes; source code changes frequently.

```dockerfile
EXPOSE 3000
```
Documents which port the app uses. Does not publish it — that happens with `-p` at runtime.

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1
```
Docker periodically polls `/health`. If it fails 3× the container is marked **unhealthy** — visible in `docker ps` and used by orchestrators to restart or route traffic away.

```dockerfile
ENV NODE_ENV=production PORT=3000
CMD ["node", "src/server.js"]
```
`ENV` sets defaults that can be overridden with `--env` at runtime. `CMD` is the default command — using the JSON array form (exec form) avoids shell signal-handling bugs.

---

## Port Mapping

```
Host machine          Container
 :8080          →      :3000
 (your PC)            (inside Docker network)
```

`-p 8080:3000` means: *"take requests arriving on host port 8080 and forward them to port 3000 inside the container."* Without this flag, the port is only reachable from within Docker's internal network.

---

## Useful Commands

```bash
# List running containers
docker ps

# View real-time logs
docker logs -f task_app

# Inspect health status
docker inspect --format='{{json .State.Health}}' task_app

# Open a shell inside the running container
docker exec -it task_app sh

# Stop and remove
docker stop task_app && docker rm task_app

# List images
docker images

# Remove the image
docker rmi task-app:1.0.0

# See container resource usage
docker stats task_app
```

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `production` | Runtime environment |
| `PORT` | `3000` | Port the server listens on |
| `APP_NAME` | `DockerTaskApp` | Display name shown in `/api/info` |

Override at runtime:
```bash
docker run -e NODE_ENV=development -e APP_NAME=MyApp -p 8080:3000 task-app:1.0.0
```

---

## Docker Compose Details

`docker-compose.yml` adds:

- **Resource limits** — CPU 0.5 cores, RAM 128 MB (container can't starve the host)
- **Log rotation** — `json-file` driver with 10 MB / 3 file limit
- **Named volume** — `app_logs` persists log data across restarts
- **Restart policy** — `unless-stopped` keeps the container up after crashes or reboots

---

## Submission Checklist

- [ ] `docker ps` showing container with status **Up** and port `0.0.0.0:3000->3000/tcp`
- [ ] Browser screenshot at `http://localhost:8080`
- [ ] `docker ps --filter name=task_app` showing **healthy** in the STATUS column (after ~30s)
- [ ] Terminal output of `curl http://localhost:3000/health`
- [ ] Terminal output of `curl http://localhost:3000/api/tasks`
- [ ] `docker images` showing the tagged image
