FROM node:22-bookworm-slim AS build
WORKDIR /srv
ENV NEXT_TELEMETRY_DISABLED=1
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/src/ src/
COPY web/public/ public/
COPY web/next.config.mjs web/postcss.config.mjs web/tsconfig.json ./
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:22-bookworm-slim
WORKDIR /srv
ENV NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production
COPY --from=build --chown=node:node /srv/ ./
COPY --chown=node:node deploy/accounts.cjs ./
USER node
RUN node --check accounts.cjs && test -r src/riset-60.csv
CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]
