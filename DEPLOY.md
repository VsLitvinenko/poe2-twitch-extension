# Деплой (Docker + cloudpub + GHCR)

Схема: два образа в `ghcr.io`, один публичный домен `https://poe2tvtiltvinenko.ru/` через cloudpub-агент внутри compose.

- `ghcr.io/vslitvinenko/poe2-twitch-extension-web` — nginx: статика Angular (`apps/extension`) + reverse proxy `/api/*` и `/health` на контейнер EBS. В интернет смотрит только `cloudpub` (публикует `web:80`); порт `web` на хосте опционально доступен только на `127.0.0.1` для проверок.
- `ghcr.io/vslitvinenko/poe2-twitch-extension-ebs` — Node 26: EBS. Внутри compose доступен как `ebs:3000`, наружу не публикуется.
- `mongo` — MongoDB 8 с volume `mongo-data` (коллекции `builds`, `channels`).
- `cloudpub` (`cloudpub/cloudpub:latest`) — агент туннеля: `command: run`, `HTTP: web:80`, фиксированный `hostname: cloudpub`, volume `cloudpub_data`. Наружу отдаёт `https://<name>.cloudpub.ru`; рабочий домен `https://poe2tvtiltvinenko.ru/` подключён как собственный домен в кабинете CloudPub (→ «Домены»).
- Volume `ebs-data` — дисковый кэш иконок (`apps/ebs/data/icon-cache-poe2wiki.json` для poe2wiki, `icon-cache.json` для poe2db). Предсобранная локальная база иконок (`data/icons/`) лежит в образе EBS (`COPY data data`) и volume'ом не перекрывается.

Фронтенд в production-сборке ходит на абсолютный `apiBase` `https://poe2tvtiltvinenko.ru` (`apps/extension/src/environments/environment.prod.ts`). Это нужно для Twitch Hosted Test: там фронтенд раздаётся с CDN Twitch, а `/api/*` и `/health` проксирует nginx на нашем домене (CORS у EBS разрешён для всех origin). При смене домена нужно поправить `environment.prod.ts` и пересобрать/перетегировать образы и zip расширения.

## Файлы

- `Dockerfile` — multi-stage, targets `ebs` и `web`.
- `docker/nginx.conf` — конфиг nginx (статика, SPA fallback, прокси `/api/` и `/health`, gzip, `client_max_body_size 2m`).
- `docker-compose.yml` — `web`, `cloudpub`, `ebs`, `mongo`.
- `.env.example` — переменные для compose.
- `apps/extension/src/environments/environment.prod.ts` — production `apiBase` (домен EBS).
- `apps/extension/src/index.html` — `<base href="./">` (работает и на корне домена, и на вложенном пути CDN Twitch).
- `.github/workflows/docker-publish.yml` — на push тега `v*`: тесты, сборка, публикация обоих образов в GHCR с тегом версии и `latest`; дополнительно кладёт артефакт `extension-<тег>` с zip-сборкой фронтенда для Twitch Hosted Test.

## 1. Сборка и публикация образов

```bash
git tag v0.2.1
git push origin v0.2.1
```

Workflow `Docker images (GHCR)` прогонит `npm ci`, `npm test`, `npm run build`, затем соберёт и запушит:

- `ghcr.io/vslitvinenko/poe2-twitch-extension-ebs:0.2.1` и `:latest`
- `ghcr.io/vslitvinenko/poe2-twitch-extension-web:0.2.1` и `:latest`

и приложит к запуску артефакт `extension-0.2.1` (`extension-v0.2.1.zip` внутри).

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

- Адрес CloudPub остаётся неизменным, пока не меняются volume `cloudpub_data` и `hostname: cloudpub` в `docker-compose.yml`. Если пересоздать агента с нуля — CloudPub выдаст новый URL. Свой домен (`poe2tvtiltvinenko.ru`) настраивается в кабинете CloudPub и переживает это.

### Тестовый режим без Twitch-расширения

В `.env`:

```dotenv
IMAGE_TAG=0.2.1
WEB_PORT=8080
CLOUDPUB_TOKEN=<токен>
EBS_NODE_ENV=development
TWITCH_EXTENSION_SECRET=
```

В `development` для канала `dev` разрешён доступ к API без JWT, а фронтенд вне Twitch автоматически переходит в dev-режим (`channelId = 'dev'`). После `docker compose up -d` проверьте:

```bash
docker compose ps                                  # все сервисы healthy/running
curl http://127.0.0.1:8080/health                  # локально, только localhost
curl https://poe2tvtiltvinenko.ru/health           # через публичный домен
```

и в браузере:

- `https://poe2tvtiltvinenko.ru/?view=config` — Build Manager (создать/активировать билд для канала `dev`);
- `https://poe2tvtiltvinenko.ru/?view=overlay` — оверлей;
- `https://poe2tvtiltvinenko.ru/?mock=blood-mage` — моки без EBS.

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

В `production` EBS не стартует без `MONGODB_URI` (задаётся в compose) и `TWITCH_EXTENSION_SECRET`, JWT Twitch проверяется на всех `/api/channel/:channelId/...` (кроме включённого только вне production bypass для `dev`). После этого обычный браузер вне Twitch данные из API не получит — UI проверяется через Twitch (Hosted Test).

### Userscript для синхронизации с poe.ninja

EBS раздаёт userscript по публичному URL (через nginx `/api/`):

- `https://poe2tvtiltvinenko.ru/api/userscript/poe-ninja-sync.user.js`

Установите [Violentmonkey](https://violentmonkey.github.io/), включите **Allow User Scripts** (Chrome → Extensions → Violentmonkey → Details), затем первый раз откройте этот URL в браузере — Violentmonkey предложит установку (ранее вставленную вручную копию можно заменить). Страница подтверждения установки у Violentmonkey локальная и не зависит от заблокированного в РФ `tampermonkey.net`. Если раньше скрипт был установлен в Tampermonkey, удалите или отключите его там, иначе оба менеджера будут запускать скрипт одновременно. В метаданных прописаны `@updateURL` и `@downloadURL` на этот же URL; Violentmonkey использует `@downloadURL` и сам проверяет и устанавливает обновления по расписанию (можно нажать «Check for updates» вручную). При изменении `scripts/poe-ninja-sync.user.js` обязательно поднимайте `@version`, иначе новая версия не установится. На странице билда userscript нажимает **Refresh character**, если кнопка доступна (при активном cooldown или статусе Up-to-date обновление пропускается), ждёт завершения обновления (до 30 с) и затем копирует PoB-код; если кнопка Refresh character отсутствует (например, нет авторизации на poe.ninja) или обновление не завершилось, копируется текущий PoB-код как fallback. Userscript принимает `targetOrigin` только от `https://*.ext-twitch.tv`, `http://localhost`/`127.0.0.1` и `https://poe2tvtiltvinenko.ru` — это покрывает Hosted Test/Released, локальный `ng serve` и Local Test с Testing Base URI на своём домене. На `dashboard.twitch.tv` скрипт также работает как bridge: открывает poe.ninja в фоновой вкладке через `GM_openInTab({ active: false, insert: true })`, получает PoB-код через GM-хранилище и закрывает вкладку, не забирая фокус у окна Twitch. Для этого в метаданных добавлены `@match https://dashboard.twitch.tv/*` и grants `GM_openInTab`, `GM_setValue`, `GM_deleteValue`, `GM_addValueChangeListener`, `GM_removeValueChangeListener`, `unsafeWindow`; после обновления скрипта пользователю нужно дать Violentmonkey обновить userscript (или нажать «Check for updates»). Если bridge недоступен, extension использует fallback через отдельное popup-окно и `window.opener`. При смене домена обновите `@updateURL`/`@downloadURL` в userscript и `apiBase` в `environment.prod.ts`, затем пересоберите образы.

### Локальная база иконок (`ICON_RESOLVER=local`)

Вместо запросов к poe2wiki/poe2db в рантайме EBS может раздавать иконки из предсобранной локальной базы `data/icons/` (`manifest.json` + `files/<id>.<ext>`), закоммиченной в репозиторий и попадающей в образ EBS через `COPY data data`. Включение в `.env`:

```dotenv
ICON_RESOLVER=local
ICONS_BASE_URL=https://poe2tvtiltvinenko.ru
```

- `GET /api/icons/<file>` (через nginx `/api/`) отдаёт файлы базы с `Cache-Control: public, max-age=31536000, immutable`; невалидное имя или отсутствующий файл — `404 NOT_FOUND`.
- Резолвер только локальный и офлайновый: ключи, отсутствующие в манифесте, дают `null` (UI показывает плейсхолдер), без сетевых фолбэков и без дискового кэша.
- `ICONS_BASE_URL` должен быть публичным доменом (`https://poe2tvtiltvinenko.ru`): фронтенд в Hosted Test работает с CDN Twitch и грузит иконки по абсолютному URL. В `docker-compose.yml` это значение задано по умолчанию для `ICONS_BASE_URL`.
- База обновляется командой `npm run build:icons` (см. `README.md`), изменения `data/icons/` коммитятся и попадают в новый образ.

### Логи EBS

EBS пишет структурированные JSON-строки в stdout/stderr контейнера:

```bash
docker compose logs -f ebs
docker compose logs --since=1h ebs
docker compose logs ebs | grep '"level":"error"'
docker compose logs ebs | grep '"msg":"request completed"' | tail -n 50
```

- Уровень задаётся `LOG_LEVEL` в `.env`: `debug`, `info` (по умолчанию), `warn`, `error` или `silent`.
- Каждый HTTP-запрос — одна запись `request completed` (`requestId`, `method`, `path`, `status`, `durationMs`); `4xx` пишутся как `warn`, `5xx` — как `error`. Необработанные ошибки — отдельная запись `unhandled request error` со стеком и тем же `requestId`. Заголовок ответа `X-Request-Id` помогает сопоставить ошибку в браузере/прокси с логом.
- Сбои внешних API иконок и дискового кэша пишутся как `warn`, события Mongo и падения процесса — как `info`/`warn`/`error`.
- Секреты и пользовательские данные в логи не попадают: JWT, `TWITCH_EXTENSION_SECRET`, `MONGODB_URI`, PoB-код, заметки и имена персонажей не логируются.
- Для `ebs` в `docker-compose.yml` включена ротация Docker-логов (`json-file`, 10 МБ × 5 файлов).

## 3. cloudpub

Агент `cloudpub` живёт в том же compose и публикует `web:80` по внутренней сети Docker: `HTTP: web:80`. Туннель открывает исходящее соединение, поэтому входящие порты на сервере не нужны.

- Наружу смотрит публичный домен `https://poe2tvtiltvinenko.ru/` (и технический `https://<name>.cloudpub.ru`); EBS и MongoDB наружу не публикуются, `/api/*` и `/health` проксирует nginx.
- `WEB_PORT` (`127.0.0.1:${WEB_PORT:-8080}:80`) — только локальный порт для `curl`/диагностики на самом сервере, из LAN он недоступен.
- Свой домен: в кабинете CloudPub → «Домены» → «Добавить», DNS-записи по инструкции кабинета, сертификат выпускается автоматически. После смены домена не забудьте обновить `apiBase` в `environment.prod.ts` и пересобрать версию.

## 4. Twitch Hosted Test

1. **Версия с фронтендом для Twitch.** Соберите и задеплойте тег (например `v0.2.1`) на сервер (`IMAGE_TAG=0.2.1`) и дождитесь успешного workflow `Docker images (GHCR)`.
2. **Zip для Files.** Скачайте артефакт `extension-v0.2.1` со страницы workflow run (GitHub Actions → нужный запуск → Artifacts). Внутри архива лежит `extension-v0.2.1.zip` — это содержимое `apps/extension/dist/extension/browser/` (index.html в корне, js/css-чанки, `favicon.ico`, `tree/1_0.json`).
   Локально на Windows zip можно собрать самому после `npm run build`:
   ```powershell
   Compress-Archive -Path apps\extension\dist\extension\browser\* -DestinationPath extension-v0.2.1.zip
   ```
3. **Asset Hosting** (Extensions Management Console → нужная версия → Asset Hosting; манифест/настройки расширения задаются здесь, в Dev Console — отдельного `manifest.json` в репозитории и zip нет):
   - **Testing Base URI**: `https://poe2tvtiltvinenko.ru/` (обязательно с `/` на конце);
   - **Тип расширения**: только **Video - Fullscreen** («Видео: на весь экран»), остальные типы не отмечать;
   - **Video - Fullscreen Viewer Path**: `index.html`;
   - **Config Path**: `index.html`;
   - **Live Config Path**: `index.html`;
   - **Save Changes**.

   Приложение — SPA: вид (`overlay` / `config` / `dashboard`) выбирается по `context.mode` Twitch helper, поэтому один `index.html` используется для всех путей.
4. **Capabilities**:
   - **Broadcaster Configuration** → `Custom/My Own Service`;
   - **Config URL allowlist** (allowlisted config URLs): `https://poe.ninja` (открытие билда для синхронизации), `https://poe2tvtiltvinenko.ru` (ссылка на установку userscript `/api/userscript/poe-ninja-sync.user.js`) и `https://violentmonkey.github.io` (ссылка на Violentmonkey) — без этого `can_link_external_content` для Config и Live Config остаётся `false`, и ссылки/кнопка **Sync from poe.ninja** не будут разрешены;
   - **Allowlist for Image Domains**: `www.poe2wiki.net` (иконки, дефолтный `ICON_RESOLVER=poe2wiki`), `cdn.poe2db.tw` (иконки для `ICON_RESOLVER=poe2db` и моков) и `poe2tvtiltvinenko.ru` (иконки для `ICON_RESOLVER=local`, раздаются EBS по `/api/icons/<file>`);
   - **Allowlist for URL Fetching Domains**: `poe2tvtiltvinenko.ru` (абсолютный `apiBase` из Hosted Test).
5. **Files**: загрузите `extension-v0.2.1.zip` и сохраните. Файлы должны лежать в корне zip (без лишней вложенной папки), без пробелов и не-ASCII в именах, размер < 100 МБ.
6. **Version Details** (для Hosted Test / ревью): заполните Name, Summary, Description, Author, категорию, Logo, Discovery Image, Screenshot и email-ы.
7. **Status**: переведите версию в **Hosted Test** (кнопка на вкладке Status) и установите расширение на свой канал (`View on Twitch and Install`).
8. **Проверка на канале**:
   - Config view (Extension Manager / кнопка настроек) — Build Manager, создание билда, JWT broadcaster проходит;
   - Live Config — редактирование текущего активного билда (мини-карточка + inline-форма);
   - **Sync from poe.ninja** в Config и в Live Config (с установленным Violentmonkey и обновлённым userscript): poe.ninja открывается в фоновой вкладке, фокус остаётся на окне Twitch, PoB-код приходит в форму, вкладка закрывается, статус жёлтый «not saved yet» — нужно нажать Save; при отсутствии bridge/старом userscript открывается popup-окно; при заблокированных popup'ах показывается понятная ошибка;
   - оверлей у зрителя — активный билд, иконки с `www.poe2wiki.net`, скрытая заметка не показывается.

   Для ревью: Violentmonkey нужен только стримеру в Config/Live Config (политика 4.7 это допускает), а ручной ввод PoB-кода работает без userscript. Укажите это в Walkthrough Guide, чтобы ревьюеры не пытались тестировать Sync без userscript.

Если менялся домен или код фронтенда — нужен новый тег, новый zip в Files и повторная проверка.

## Обновление версии

```dotenv
IMAGE_TAG=0.2.1
```

```bash
docker compose pull
docker compose up -d
```

Откат — вернуть предыдущий `IMAGE_TAG` и повторить `pull`/`up -d`.

## Данные

- `mongo-data` — билды и активный билд каналов (переживает пересоздание контейнеров).
- `ebs-data` — кэш иконок (`icon-cache-poe2wiki.json`, `icon-cache.json`).
- `data/icons/` — локальная база иконок в образе EBS (не в volume; обновляется через `npm run build:icons` + новый образ).
- `cloudpub_data` — идентификатор cloudpub-агента (от него зависит стабильность публичного URL).

## Дальше (M6/M7)

- Hosted Test на реальном канале (см. раздел 4).
- Ревью Twitch и статус Released (M7).
