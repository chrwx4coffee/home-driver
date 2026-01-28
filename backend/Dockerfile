FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm install

COPY . .

RUN npx prisma generate

RUN chmod +x start.sh

EXPOSE 3000

CMD ["./start.sh"]
