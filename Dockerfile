FROM golang:1.27-bookworm AS go-runtime

FROM node:26-bookworm AS development

COPY --from=go-runtime /usr/local/go /usr/local/go

ENV PATH="/usr/local/go/bin:${PATH}"
ENV GOPATH=/go
ENV GOMODCACHE=/go/pkg/mod
ENV GOCACHE=/root/.cache/go-build

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        git \
        make \
        tzdata \
    && rm -rf /var/lib/apt/lists/*

COPY go.mod go.sum ./

RUN go mod download

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

RUN mkdir -p storage/logs \
    storage/framework \
    storage/app

EXPOSE 8000 5173

CMD ["npm", "run", "dev:server"]