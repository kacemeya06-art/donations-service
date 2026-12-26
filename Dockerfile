FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
EXPOSE 3003
CMD ["sh", "-c", "node src/models/init.js && node src/app.js"]