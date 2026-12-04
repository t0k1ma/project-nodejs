FROM node:22-slim

WORKDIR /app

RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --omit=dev

COPY prisma ./prisma
RUN npx prisma generate

COPY src ./src
RUN mkdir -p /app/data /app/uploads/products

EXPOSE 3000

CMD ["sh", "-c", "npx prisma db push && node prisma/seed.js && node src/server.js"]
