# OKAMI Vulnerable CRM backend. INTENTIONALLY VULNERABLE: training use only.
# The code-execution bugs run inside this container, so the compose file runs it as an
# unprivileged user, with no capabilities, resource limits and no internet access.
FROM node:22-slim

RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
# Decoy "app secrets" for the path-traversal lab (fake values only).
COPY lab.env /app/.env
RUN mkdir -p /app/uploads /app/data && printf 'Welcome to Okami document storage.\n' > /app/uploads/welcome.txt \
    && chown -R node:node /app/uploads /app/data

USER node
ENV NODE_ENV=development PORT=3001
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -fsS http://localhost:3001/api/v1/health || exit 1
CMD ["node", "server.js"]
