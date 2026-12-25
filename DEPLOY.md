# Деплой (Docker + cloudpub + GHCR)

Схема: два образа в `ghcr.io`, один публичный домен через cloudpub.

- `ghcr.io/vslitvinenko/poe2-twitch-extension-web` — nginx: статика Angular (`apps/extension`) + reverse proxy `/api/*` и `/health` на контейнер EBS. Наружу публикуется только он.
- `ghcr.io/vslitvinenko/poe2-twitch-extension-ebs` — Node 26: EBS. Внутри compose доступен как `ebs:3000`, наружу не публикуется.
- `mongo` — MongoDB 8 с volume `mongo-data` (коллекции `builds`, `channels`).
- Volume `ebs-data` — дисковый кэш иконок `apps/ebs/data/icon-cache.json`.

Фронтенд в production-сборке ходит на относительный `apiBase` (`''`), поэтому домен EBS не нужно зашивать в образ и пересобирать его при смене домена.

## Файлы

- `Dockerfile` — multi-stage, targets `ebs` и `web`.
- `docker/nginx.conf` — конфиг nginx (статика, SPA fallback, прокси `/api/` и `/health`, gzip, `client_max_body_size 2m`).
- `docker-compose.yml` — `web`, `ebs`, `mongo`.
- `.env.example` — переменные для compose.
- `.github/workflows/docker-publish.yml` — на push тега `v*`: тесты, сборка, публикация обоих образов в GHCR с тегом версии и `latest`.

## 1. Сборка и публикация образов

```bash
git tag v0.1.0
git push origin v0.1.0
```

Workflow `Docker images (GHCR)` прогонит `npm ci`, `npm test`, `npm run build`, затем соберёт и запушит:

- `ghcr.io/vslitvinenko/poe2-twitch-extension-ebs:0.1.0` и `:latest`
- `ghcr.io/vslitvinenko/poe2-twitch-extension-web:0.1.0` и `:latest`

Если пакеты в GHCR приватные, на домашнем сервере нужен логин с PAT (scope `read:packages`):

```bash
docker login ghcr.io -u <github-username>
```

## 2. Запуск на домашнем сервере

Скопируйте на сервер `docker-compose.yml` и `.env.example` (переименуйте в `.env`):

```bash
cp .env.example .env
# отредактируйте .env
docker compose pull
docker compose up -d
docker compose ps
```

### Тестовый режим без Twitch-расширения (секрета пока нет)

В `.env`:

```dotenv
IMAGE_TAG=latest
WEB_PORT=8080
EBS_NODE_ENV=development
TWITCH_EXTENSION_SECRET=
```

В `development` для канала `dev` разрешён доступ к API без JWT, а фронтенд вне Twitch автоматически переходит в dev-режим (`channelId = 'dev'`). После `docker compose up -d` проверьте:

```bash
curl http://localhost:8080/health
```

и в браузере:

- `https://<домен-cloudpub>/?view=config` — Build Manager (создать/активировать билд для канала `dev`);
- `https://<домен-cloudpub>/?view=overlay` — оверлей;
- `https://<домен-cloudpub>/?mock=blood-mage` — моки без EBS.

### Боевой режим с Twitch

1. Создайте расширение в Twitch Dev Console (тип Video Overlay) и возьмите **Extension Secret** (base64).
2. В `.env`:

```dotenv
EBS_NODE_ENV=production
TWITCH_EXTENSION_SECRET=<base64-секрет из Dev Console>
```

3. `docker compose up -d`.

В `production` EBS не стартует без `MONGODB_URI` (задаётся в compose) и `TWITCH_EXTENSION_SECRET`, JWT Twitch проверяется на всех `/api/channel/:channelId/...` (кроме включённого только вне production bypass для `dev`).

## 3. cloudpub

Туннель наводится только на web-контейнер, например `http://localhost:8080` (или `http://127.0.0.1:8080`, если в `.env` `WEB_PORT=127.0.0.1:8080`). EBS и MongoDB наружу не публикуются: `/api/*` и `/health` проксирует nginx.

## Обновление версии

```dotenv
IMAGE_TAG=0.2.0
```

```bash
docker compose pull
docker compose up -d
```

## Данные

- `mongo-data` — билды и активный билд каналов (переживает пересоздание контейнеров).
- `ebs-data` — кэш иконок (`icon-cache.json`).

## Дальше (M6/M7)

- `manifest.json` расширения (views `panel`/`config`/`live_config`, allowlist `connect-src` и `img-src cdn.poe2db.tw`) — нужен публичный домен и созданное расширение.
- Hosted Test и ревью Twitch.
