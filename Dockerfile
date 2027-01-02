FROM node:24-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["sh", "-c", "if [ -z \"$SUPABASE_URL\" ] && [ \"$AUTO_SEED_DEMO\" = \"true\" ]; then node server/seed-demo.js; fi && node server/index.js"]
