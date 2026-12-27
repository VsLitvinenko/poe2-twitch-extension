# syntax=docker/dockerfile:1

ARG NODE_IMAGE=node:26-alpine
ARG NGINX_IMAGE=nginx:alpine

# ---- Install dependencies (all workspaces) ----
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/ebs/package.json apps/ebs/
COPY apps/extension/package.json apps/extension/
COPY packages/shared/package.json packages/shared/
RUN npm ci

# ---- Build shared -> EBS -> extension ----
FROM deps AS build
COPY . .
RUN npm run build

# ---- EBS runtime ----
FROM ${NODE_IMAGE} AS ebs
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/ebs/package.json apps/ebs/
COPY apps/extension/package.json apps/extension/
COPY packages/shared/package.json packages/shared/
RUN npm ci --omit=dev --workspace @poe2-twitch/ebs --workspace @poe2-twitch/shared \
    && npm cache clean --force
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/ebs/dist apps/ebs/dist
COPY --from=build /app/scripts/poe-ninja-sync.user.js scripts/poe-ninja-sync.user.js
COPY data data
RUN mkdir -p apps/ebs/data && chown -R node:node /app/apps/ebs/data
USER node
ENV PORT=3000
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health > /dev/null || exit 1
CMD ["node", "apps/ebs/dist/index.js"]

# ---- Web runtime: Angular static files + reverse proxy to EBS ----
FROM ${NGINX_IMAGE} AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/extension/dist/extension/browser /usr/share/nginx/html
EXPOSE 80
