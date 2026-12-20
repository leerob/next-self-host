FROM oven/bun:1.5.0 AS bun
FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

FROM deps AS builder
ARG NEXT_PUBLIC_SAFE_KEY=safe-key
COPY . .
RUN node node_modules/next/dist/bin/next build

FROM deps AS migrate
COPY scripts/migrate.mjs scripts/
COPY app/db/migrations/ app/db/migrations/
USER node
CMD ["node", "scripts/migrate.mjs"]

FROM base AS cleanup
COPY scripts/cleanup.mjs scripts/
USER node
CMD ["node", "scripts/cleanup.mjs"]

FROM base AS runner
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=builder /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
