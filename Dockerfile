# syntax=docker/dockerfile:1

# ---- deps -------------------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY package.json package-lock.json* ./
COPY prisma ./prisma
RUN npm ci

# ---- builder ----------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# prisma/schema.prisma targets SQLite for local development. The image runs
# against the Postgres service in docker-compose.yml, so the provider is
# switched here before the client is generated (and the copied schema is what
# `prisma db push` uses inside the container). Pass
# `--build-arg DATABASE_PROVIDER=sqlite` to build a single-machine SQLite image.
ARG DATABASE_PROVIDER=postgresql
RUN sed -i "s/^\([[:space:]]*provider[[:space:]]*=[[:space:]]*\)\"sqlite\"/\1\"${DATABASE_PROVIDER}\"/" prisma/schema.prisma \
  && grep -q "provider = \"${DATABASE_PROVIDER}\"" prisma/schema.prisma
RUN npx prisma generate
# NEXT_PUBLIC_* values are compiled into the build, so the public URL used by
# robots.txt and sitemap.xml has to be known here, not only at runtime.
ARG NEXT_PUBLIC_SITE_URL=https://swisstechnologies.ae
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
RUN npm run build

# ---- runner -----------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app
# TZ: the dashboard and reports split days at local midnight, so the server
# clock must be UAE time — a container otherwise runs on UTC, 4 hours behind.
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    TZ=Asia/Dubai

RUN apk add --no-cache openssl curl tzdata \
  && addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder /app/package.json /app/package-lock.json* ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts

# Admin-uploaded photos live on a volume, not in the image.
RUN mkdir -p /app/public/uploads && chown -R nextjs:nodejs /app/public/uploads
VOLUME ["/app/public/uploads"]

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl -fsS http://127.0.0.1:3000/api/health || exit 1

CMD ["npm", "run", "start"]
