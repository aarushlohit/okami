# Blue Moon Crowd Triage API.
FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
# Images and the generated JWT secret live here (a volume in compose).
RUN mkdir -p /data && chown -R node:node /data
USER node
ENV PORT=3002 TRIAGE_DATA_DIR=/data NODE_ENV=production
EXPOSE 3002
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -fsS http://localhost:3002/api/v1/health || exit 1
CMD ["node", "server.js"]
