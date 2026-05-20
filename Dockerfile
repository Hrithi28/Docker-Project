# ─────────────────────────────────────────────────────────────
# Stage 1 — Dependencies
#   Installs only production npm packages.
#   Keeping this as a separate stage means Docker can cache it
#   independently; rebuilds only re-run if package.json changes.
# ─────────────────────────────────────────────────────────────
FROM node:18-alpine AS deps

WORKDIR /app

# Copy dependency manifests first (layer-cache optimisation)
COPY package*.json ./

# Install production dependencies only
RUN npm ci --only=production


# ─────────────────────────────────────────────────────────────
# Stage 2 — Final image
#   Copies only what is needed to run the app.
#   Results in a smaller, safer image (no dev tooling, no cache).
# ─────────────────────────────────────────────────────────────
FROM node:18-alpine AS final

# Add labels for image metadata
LABEL maintainer="student@example.com"
LABEL version="1.0.0"
LABEL description="Intermediate Docker project - Task Manager API"

# Create a non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Copy production node_modules from the deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application source code
COPY src/ ./src/
COPY public/ ./public/
COPY package.json ./

# Set ownership so the non-root user can read all files
RUN chown -R appuser:appgroup /app

# Switch to non-root user
USER appuser

# Expose the port the app listens on
EXPOSE 3000

# Health check — Docker will poll this to decide if the
# container is healthy. Fails fast (3s timeout) and retries 3x
# before marking the container as unhealthy.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

# Environment defaults (can be overridden at docker run time)
ENV NODE_ENV=production \
    PORT=3000 \
    APP_NAME=DockerTaskApp

# Start the server
CMD ["node", "src/server.js"]
