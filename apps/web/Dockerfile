# syntax=docker/dockerfile:1

FROM node:22-alpine

# pnpm version comes from the root package.json "packageManager" field.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable

WORKDIR /app

# Copy the whole monorepo: the web app imports the shared UI package.
COPY . .

RUN pnpm install --frozen-lockfile

# NEXT_PUBLIC_* values are inlined into the client bundle at build time.
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1

RUN pnpm --filter @team-sync/web build

ENV NODE_ENV=production

EXPOSE 3000

WORKDIR /app/apps/web

CMD ["pnpm", "start"]
