# CRM web app: build with pnpm (workspace), serve with nginx.
# Build context is the REPO ROOT:  docker build -f apps/web/Dockerfile .
FROM node:22-slim AS build
RUN npm install -g pnpm@12.21.0
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages ./packages
COPY apps/web ./apps/web
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @bluemoon/shared --filter @bluemoon/ui build \
    && pnpm --filter @bluemoon/web build

FROM nginx:1.27-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
