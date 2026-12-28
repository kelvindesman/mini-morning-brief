# Build from the repository root: docker build -f api/Dockerfile .
FROM node:22-alpine AS build
WORKDIR /repo
RUN npm install --global pnpm@10.33.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY api/package.json api/
RUN pnpm install --frozen-lockfile --filter api
COPY api api
RUN pnpm --filter api build && pnpm --filter api deploy --prod --legacy /out

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /out .
USER node
CMD ["node", "dist/main.js"]
