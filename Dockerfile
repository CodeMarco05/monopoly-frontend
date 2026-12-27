# syntax=docker/dockerfile:1

FROM node:24-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
RUN npm install --global pnpm@12.29.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
# The browser gets these, so they are fixed when the image is built.
ARG NEXT_PUBLIC_API_URL=http://localhost:8080
ARG NEXT_PUBLIC_POCKET_ID_URL
ARG NEXT_PUBLIC_POCKET_ID_CLIENT_ID
ARG NEXT_PUBLIC_POCKET_ID_RESOURCE
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_POCKET_ID_URL=$NEXT_PUBLIC_POCKET_ID_URL \
    NEXT_PUBLIC_POCKET_ID_CLIENT_ID=$NEXT_PUBLIC_POCKET_ID_CLIENT_ID \
    NEXT_PUBLIC_POCKET_ID_RESOURCE=$NEXT_PUBLIC_POCKET_ID_RESOURCE \
    NEXT_OUTPUT=standalone
RUN pnpm build

FROM base AS run
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD wget -qO /dev/null http://127.0.0.1:3000/ || exit 1
CMD ["node", "server.js"]
