# Деплой (Docker + cloudpub + GHCR)

Схема: два образа в `ghcr.io`, один публичный домен через cloudpub-агент внутри compose.

- `ghcr.io/vslitvinenko/poe2-twitch-extension-web` — nginx: статика Angular (`apps/extension`) + reverse proxy `/api/*` и `/health` на контейнер EBS. В интернет смотрит только `cloudpub` (публикует `web:80`); порт `web` на хосте опционально доступен только на `127.0.0.1` для проверок.
- `ghcr.io/vslitvinenko/poe2-twitch-extension-ebs` — Node 26: EBS. Внутри compose доступен как `ebs:3000`, наружу не публикуется.
- `mongo` — MongoDB 8 с volume `mongo-data` (коллекции `builds`, `channels`).
- `cloudpub` (`cloudpub/cloudpub:latest`) — агент туннеля: `command: run`, `HTTP: web:80`, фиксированный `hostname: cloudpub`, volume `cloudpub_data`. Наружу отдаёт публичный `https://<name>.cloudpub.ru`.
- Volume `ebs-data` — дисковый кэш иконок (`apps/ebs/data/icon-cache-poe2wiki.json` для poe2wiki, `icon-cache.json` для poe2db).

Фронтенд в production-сборке ходит на относительный `apiBase` (`''`), поэтому домен EBS не нужно зашивать в образ и пересобирать его при смене домена.

## Файлы

- `Dockerfile` — multi-stage, targets `ebs` и `web`.
- `docker/nginx.conf` — конфиг nginx (статика, SPA fallback, прокси `/api/` и `/health`, gzip, `client_max_body_size 2m`).
- `docker-compose.yml` — `web`, `cloudpub`, `ebs`, `mongo`.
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

Пакеты в GHCR должны быть **Public** (GitHub → Packages → пакет → Package settings → Change visibility → Public), тогда на сервере логин не нужен. Если пакеты приватные — нужен PAT со scope `read:packages`:

```bash
docker login ghcr.io -u <github-username>
```

## 2. Запуск на домашнем сервере

Скопируйте на сервер `docker-compose.yml` и `.env.example` (переименуйте в `.env`):

```bash
cp .env.example .env
# отредактируйте .env: CLOUDPUB_TOKEN, IMAGE_TAG, EBS_NODE_ENV, TWITCH_EXTENSION_SECRET
docker compose pull
docker compose up -d
docker compose ps
```

- `CLOUDPUB_TOKEN` — API-токен с главной страницы личного кабинета [cloudpub.ru](https://cloudpub.ru). Нужен **отдельный** токен/агент: не используйте токен, уже занятый другим стеком на этом сервере.
- Первый запуск создаст агента в сервисе `cloudpub` и опубликует `web:80`. Публичный адрес `https://<name>.cloudpub.ru` виден в кабинете CloudPub и в логах:

```bash
docker compose logs cloudpub | grep -i cloudpub
```

- Адрес остаётся неизменным, пока не меняются volume `cloudpub_data` и `hostname: cloudpub` в `docker-compose.yml`. Если пересоздать агента с нуля — CloudPub выдаст новый URL.

### Тестовый режим без Twitch-расширения (секрета пока нет)

В `.env`:

```dotenv
IMAGE_TAG=0.1.0
WEB_PORT=8080
CLOUDPUB_TOKEN=<токен>
EBS_NODE_ENV=development
TWITCH_EXTENSION_SECRET=
```

В `development` для канала `dev` разрешён доступ к API без JWT, а фронтенд вне Twitch автоматически переходит в dev-режим (`channelId = 'dev'`). После `docker compose up -d` проверьте:

```bash
docker compose ps                                  # все сервисы healthy/running
curl http://127.0.0.1:8080/health                  # локально, только localhost
curl https://<домен-cloudpub>/health               # через публичный туннель
```

и в браузере:

- `https://<домен-cloudpub>/?view=config` — Build Manager (создать/активировать билд для канала `dev`);
- `https://<домен-cloudpub>/?view=overlay` — оверлей;
- `https://<домен-cloudpub>/?mock=blood-mage` — моки без EBS.

### Боевой режим с Twitch

1. Создайте расширение в Twitch Dev Console (Extensions → Create Extension, затем версия с типом **Video - Fullscreen**).
2. В Dev Console откройте **Extension Settings** → **Extension Client Configuration** → **Create New Secret** и скопируйте **Key** (base64-строка).
   - Каждый новый запрос секрета переводит старый в истечение через 65 минут — используйте последний созданный.
3. В `.env`:

```dotenv
EBS_NODE_ENV=production
TWITCH_EXTENSION_SECRET=<base64-секрет из Extension Settings → Key>
```

4. `docker compose up -d ebs`.

В `production` EBS не стартует без `MONGODB_URI` (задаётся в compose) и `TWITCH_EXTENSION_SECRET`, JWT Twitch проверяется на всех `/api/channel/:channelId/...` (кроме включённого только вне production bypass для `dev`).

## 3. cloudpub

Агент `cloudpub` живёт в том же compose и публикует `web:80` по внутренней сети Docker: `HTTP: web:80`. Туннель открывает исходящее соединение, поэтому входящие порты на сервере не нужны.

- Наружу смотрит только публичный URL CloudPub; EBS и MongoDB наружу не публикуются, `/api/*` и `/health` проксирует nginx.
- `WEB_PORT` (`127.0.0.1:${WEB_PORT:-8080}:80`) — только локальный порт для `curl`/диагностики на самом сервере, из LAN он недоступен.
- Свой домен: в кабинете CloudPub → «Домены» → «Добавить», DNS-записи по инструкции кабинета, сертификат выпускается автоматически. После смены домена пересобирать образы не нужно.

## Обновление версии

```dotenv
IMAGE_TAG=0.2.0
```

```bash
docker compose pull
docker compose up -d
```

Откат — вернуть предыдущий `IMAGE_TAG` и повторить `pull`/`up -d`.

## Данные

- `mongo-data` — билды и активный билд каналов (переживает пересоздание контейнеров).
- `ebs-data` — кэш иконок (`icon-cache-poe2wiki.json`, `icon-cache.json`).
- `cloudpub_data` — идентификатор cloudpub-агента (от него зависит стабильность публичного URL).

## Дальше (M6/M7)

- `manifest.json` расширения (views `config`/`live_config`, allowlist `connect-src` и `img-src www.poe2wiki.net`) — нужен публичный домен и созданное расширение.
- Hosted Test и ревью Twitch.
