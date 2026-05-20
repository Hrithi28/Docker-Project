#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# run.sh — Helper script for common Docker commands
# Usage: bash scripts/run.sh [command]
# ─────────────────────────────────────────────────────────────

set -euo pipefail

IMAGE_NAME="task-app"
IMAGE_TAG="1.0.0"
CONTAINER_NAME="task_app"
HOST_PORT=8080
CONTAINER_PORT=3000

print_usage() {
  echo ""
  echo "  Usage: bash scripts/run.sh [command]"
  echo ""
  echo "  Commands:"
  echo "    build     Build the Docker image"
  echo "    run       Run the container (removes old one first)"
  echo "    stop      Stop and remove the container"
  echo "    logs      Follow container logs"
  echo "    shell     Open a shell inside the running container"
  echo "    health    Check container health status"
  echo "    compose   Start with docker-compose"
  echo "    clean     Remove image and container"
  echo ""
}

build() {
  echo "🔨 Building image ${IMAGE_NAME}:${IMAGE_TAG}..."
  docker build \
    --tag "${IMAGE_NAME}:${IMAGE_TAG}" \
    --tag "${IMAGE_NAME}:latest" \
    --file Dockerfile \
    .
  echo "✅ Build complete."
  docker images "${IMAGE_NAME}"
}

run_container() {
  echo "🧹 Removing old container (if any)..."
  docker rm -f "${CONTAINER_NAME}" 2>/dev/null || true

  echo "🚀 Starting container..."
  docker run \
    --detach \
    --name "${CONTAINER_NAME}" \
    --publish "${HOST_PORT}:${CONTAINER_PORT}" \
    --env NODE_ENV=production \
    --env APP_NAME="${IMAGE_NAME}" \
    --restart unless-stopped \
    "${IMAGE_NAME}:latest"

  echo ""
  echo "✅ Container running!"
  echo "   → http://localhost:${HOST_PORT}"
  echo "   → http://localhost:${HOST_PORT}/health"
  echo "   → http://localhost:${HOST_PORT}/api/info"
  echo "   → http://localhost:${HOST_PORT}/api/tasks"
}

stop_container() {
  echo "🛑 Stopping container..."
  docker stop "${CONTAINER_NAME}" && docker rm "${CONTAINER_NAME}"
  echo "✅ Removed."
}

show_logs() {
  docker logs --follow --tail 50 "${CONTAINER_NAME}"
}

open_shell() {
  docker exec -it "${CONTAINER_NAME}" sh
}

check_health() {
  echo "🏥 Health:"
  docker inspect --format='{{json .State.Health}}' "${CONTAINER_NAME}" | python3 -m json.tool 2>/dev/null || \
    curl -s http://localhost:${HOST_PORT}/health | python3 -m json.tool
}

compose_up() {
  docker compose up --build --detach
  echo "✅ Stack is up. http://localhost:${HOST_PORT}"
}

clean() {
  docker rm -f "${CONTAINER_NAME}" 2>/dev/null || true
  docker rmi -f "${IMAGE_NAME}:${IMAGE_TAG}" "${IMAGE_NAME}:latest" 2>/dev/null || true
  echo "✅ Cleaned."
}

CMD="${1:-}"
case "$CMD" in
  build)   build ;;
  run)     run_container ;;
  stop)    stop_container ;;
  logs)    show_logs ;;
  shell)   open_shell ;;
  health)  check_health ;;
  compose) compose_up ;;
  clean)   clean ;;
  *)       print_usage ;;
esac
