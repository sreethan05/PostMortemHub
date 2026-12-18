FROM node:22-alpine AS build

WORKDIR /workspace
COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
RUN npm ci

COPY client ./client
COPY server ./server
RUN npm run build --workspace client

FROM node:22-alpine AS runtime

ENV NODE_ENV=production \
    PORT=4000
WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json client/package.json
COPY server/package.json server/package.json
RUN npm ci --omit=dev --workspace server --include-workspace-root=false \
    && npm cache clean --force

COPY --from=build --chown=node:node /workspace/server/src ./server/src
COPY --from=build --chown=node:node /workspace/client/dist ./client/dist

WORKDIR /app/server
USER node
EXPOSE 4000
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=3s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/api/health/live').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["sh", "-c", "if [ \"$SEED_DEMO_USERS\" = \"true\" ]; then node src/scripts/seed.js; fi; exec node src/index.js"]
