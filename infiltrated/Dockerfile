FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server server
COPY shared shared
COPY client client
ENV NODE_ENV=production PORT=8080 DADOS=/dados
RUN mkdir /dados && chown node /dados
VOLUME /dados
USER node
EXPOSE 8080
HEALTHCHECK CMD wget -qO- http://127.0.0.1:8080/api/saude || exit 1
CMD ["node", "server/index.js"]
