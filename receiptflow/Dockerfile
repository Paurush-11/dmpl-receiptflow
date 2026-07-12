# ---- Builder ----
FROM node:22-bookworm-slim AS builder
WORKDIR /app
# Toolchain in case better-sqlite3 has to compile from source.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json* ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---- Runner ----
FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
# SQLite DB + uploaded receipts live on a persistent volume.
ENV DATA_DIR=/data
ENV PORT=3100
ENV HOSTNAME=0.0.0.0
RUN mkdir -p /data && chown node:node /data
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
USER node
VOLUME /data
EXPOSE 3100
CMD ["node", "server.js"]
