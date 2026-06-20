# syntax=docker/dockerfile:1

# ----------------------------------------------------------------------------
# mindHub — production image for the Next.js 16 app.
# Multi-stage build using Next.js "standalone" output for a small final image.
# ----------------------------------------------------------------------------

# 1) Dependencies — install with a clean, reproducible lockfile install.
FROM node:22-alpine AS deps
WORKDIR /app
# libc6-compat is occasionally needed by native deps on Alpine.
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# 2) Builder — compile the Next.js app.
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# NEXT_PUBLIC_* values are inlined at build time. Override with --build-arg.
ARG NEXT_PUBLIC_API_URL=""
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_TELEMETRY_DISABLED=1
# GEMINI_API_KEY must exist at build because lib/gemini/client.ts throws at
# module load if it's missing (imported by a route compiled during build).
ARG GEMINI_API_KEY="build-time-placeholder"
ENV GEMINI_API_KEY=${GEMINI_API_KEY}
RUN npm run build

# 3) Runner — minimal runtime image.
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Run as a non-root user.
RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

# Copy the standalone server, static assets, and public files.
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

# The standalone build emits server.js at the app root.
CMD ["node", "server.js"]
