# PoE2 Twitch Extension

Twitch Extension (**Overlay / Video — Fullscreen**) для просмотра билда персонажа Path of Exile 2 прямо на стриме.

Источник данных — **PoB2-код** (экспорт из [Path of Building Community для PoE2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2), MIT): без GGG API и OAuth.

Полный план разработки — в [PLAN.md](./PLAN.md).

## Структура (npm workspaces)

```
apps/
  extension/        # Angular 22: overlay (Gear / Gems / Passives / Stats / PoB Code), Build Manager (Config), Live Config (dashboard)
    src/app/core/   # TwitchService, BuildStore, BuildManagerStore, BuildApiService, PassiveTreeService, GemDescriptionsService, PobCodeService, LazyAsset, IconFallback
    src/app/features/
      build-panel/          # панель оверлея (шапка, вкладки, заметка)
      gear/                 # GearTab + item-slot/ + item-tooltip/
      gems/                 # GemsTab + gem-tooltip/ (плавающий тултип)
      passives/             # PassivesTab + passive-tree-view/ (Canvas) + tree-geometry.ts
      stats/                # StatsTab + stats-config.ts
      pob-code/             # PobCodeTab (скрытая вкладка с readonly textarea, автофокус и выделение кода)
      build-manager/        # BuildManager + build-form/
  ebs/              # Extension Backend Service: Node.js + TypeScript + Express (парсер PoB, REST, иконки, JWT, MongoDB)
packages/
  shared/           # общие типы и DTO (билд, предмет, камень, пассивки, дерево, слоты, API)
data/
  tree/1_0.json       # урезанное дерево пассивок PoB2 (nodes/edges/groups/constants/classes)
  item-bases.json     # список базовых типов предметов PoB2 (для MAGIC-предметов)
  gem-descriptions.json # описания камней PoB2 по skillId (шапка + описание тултипа в Gems)
  icons/              # локальная база иконок для ICON_RESOLVER=local: manifest.json + files/<id>.<ext>
scripts/
  build-tree-data.mjs       # генератор data/tree/<version>.json
  build-item-bases.mjs      # генератор data/item-bases.json
  build-gem-descriptions.mjs # генератор data/gem-descriptions.json
  build-icon-base.mts       # генератор локальной базы иконок data/icons/ (через poe2db)
  lib/icon-base-sources.ts  # парсеры PoB-данных (классы, уникаты, камни) для build:icons
  lib/icon-base-build.mts   # ядро сборки базы иконок
  poe-ninja-sync.user.js    # Violentmonkey userscript для синхронизации PoB-кода с poe.ninja (раздаётся EBS)
```

## Требования

- Node.js 26+ (проверено на v26.15.1)
- npm 11+

## Быстрый старт

```bash
npm install

# Backend (EBS, http://localhost:3000) — переменные окружения см. в apps/ebs/.env.example
npm run start:ebs

# Frontend (Angular dev server, http://localhost:4200)
npm run start:extension
```

Переменные окружения EBS: `PORT`, `NODE_ENV`, `MONGODB_URI` (в dev можно не задавать — используется in-memory-хранилище, данные теряются при рестарте; в production обязателен), `TWITCH_EXTENSION_SECRET` (base64-секрет расширения Twitch; в production обязателен для проверки JWT), `ICON_RESOLVER` (`poe2wiki` по умолчанию — загрузка/кэш иконок с poe2wiki.net; `poe2db` — с poe2db.tw; `local` — иконки из предсобранной локальной базы `data/icons/`, раздаётся EBS по `GET /api/icons/<file>`, промахи остаются `null` без сети; `none` — `NullIconResolver`, все иконки `null` без сети и кэша), `ICONS_BASE_URL` (публичный базовый URL EBS для `ICON_RESOLVER=local`, например `https://poe2tvtiltvinenko.ru`; пустой — корне-относительные `/api/icons/<file>`), `LOG_LEVEL` (`debug`, `info` по умолчанию, `warn`, `error` или `silent` — см. `DEPLOY.md`).

Dev-режим фронтенда: если Twitch helper недоступен или `onAuthorized` не пришёл за ~1,5 с, `TwitchService` переходит в dev-режим (`channelId = 'dev'`). Вид интерфейса задаётся query-параметром `?view=overlay|config|dashboard` (по умолчанию `overlay`): `?view=config` — Build Manager (создание/редактирование/удаление билдов), `?view=dashboard` — Live Config (редактирование текущего активного билда inline-формой без модального окна). В dev-режиме запросы к EBS для канала `dev` идут без JWT. Если EBS недоступен или задан `?mock=<id|номер>`, оверлей работает на `MOCK_BUILDS` (`mock/mock-builds.ts`: `blood-mage`, `chayula`, `ritualist`) с переключателем mock-билдов в шапке; при доступном EBS и `404 NO_BUILD` показывается состояние «билд не настроен» без подмены моком. Дерево пассивок грузится лениво из `apps/extension/public/tree/1_0.json` (копия `data/tree/1_0.json`) в dev/mock-режиме или из EBS (`GET /api/tree/:version`) в Twitch. Описания камней для тултипа вкладки Gems лениво загружаются из статического ассета `apps/extension/public/gems/descriptions.json` (копия `data/gem-descriptions.json`) при первом открытии вкладки; запросов к EBS для них нет. PoB-код загружается отдельным запросом `GET /api/channel/:channelId/build/code` при применении билда и кэшируется до Refresh/смены активного билда; в mock-режиме код недоступен. В хедере есть кнопка **Copy PoB Code**: при успехе кнопка на ~2 с показывает «Copied» с галочкой (ширина кнопки не меняется), при неудаче (буфер заблокирован в iframe, ошибка загрузки, mock-режим) вкладка **PoB Code** становится видимой, открывается с баннером-объяснением, а код автоматически выделяется для ручного копирования (`Ctrl+C` / `⌘C`). По умолчанию вкладка скрыта.

## Сборка и тесты

```bash
npm run build            # shared -> ebs -> extension
npm run build:shared
npm run build:ebs
npm run build:extension

npm test                 # тесты EBS (node:test + tsx --test) на фикстуре PoB-кода
```

## Деплой

Docker-образы (`ebs` и `web` с nginx-прокси) публикуются в `ghcr.io` по тегу `v*`, на домашнем сервере запускаются через `docker-compose.yml` (web + cloudpub + EBS + MongoDB) и публикуются наружу доменом `https://poe2tvtiltvinenko.ru/` (cloudpub). Подробности, включая подготовку к Twitch Hosted Test, — в [DEPLOY.md](./DEPLOY.md).

## Генерация ассетов

```bash
npm run build:tree       # data/tree/1_0.json + apps/extension/public/tree/1_0.json (из PoB2, ветка dev)
npm run build:bases      # data/item-bases.json (из src/Data/Bases/*.lua PoB2)
npm run build:gems       # data/gem-descriptions.json + apps/extension/public/gems/descriptions.json (из src/Data/Skills/*.lua PoB2)
npm run build:icons      # data/icons/manifest.json + data/icons/files/* (локальная база иконок через poe2db)
```

`build:icons` собирает базу из тех же запросов, что EBS делает в рантайме: классы/ассценданси из `data/tree/1_0.json`, базовые типы из `data/item-bases.json`, уникаты из `src/Data/Uniques/*.lua` и `src/Data/Uniques/Special/{Generated,New,race}.lua` PoB2 (в `Special/Generated.lua` уникаты заданы не `[[...]]`-блоками, а Lua-таблицами; парсер берёт только таблицы, добавляемые в `data.uniques.generated`) и камни из `src/Data/Gems.lua` PoB2. Для шаблонных minion-камней (`Companion: {0}`, `Spectre: {0}`, `Soul Crystal: {0}`) в базу добавляются иконки базовых камней `Tame Beast`, `Bind Spectre` и `His Grave Command`. URL иконок резолвятся через `Poe2DbIconResolver` (общий дисковый кэш `apps/ebs/data/icon-cache.json`), файлы скачиваются в `data/icons/files/<id>.<ext>` (`<id>` — первые 16 hex SHA-256 исходного URL) и записываются в `data/icons/manifest.json` (`{ version: 1, generatedAt, entries: { <iconKey>: "files/<id>.<ext>" } }`). Сборка идемпотентна и инкрементальна: уже скачанные файлы не перекачиваются, записи видов, не участвующих в запуске, сохраняются, неиспользуемые файлы удаляются; `--dry-run` только резолвит URL, `--refresh` игнорирует кэш резолвера, `--only=gem,item,character` ограничивает виды, `--concurrency=N` задаёт параллельность. Изменения в `data/icons/` коммитятся в репозиторий и попадают в Docker-образ (`COPY data data`).

`build:tree` по умолчанию качает `1_0`; версия передаётся аргументом (`node scripts/build-tree-data.mjs 1_0`). Поддерживаемая версия дерева — `1_0` (см. `SUPPORTED_TREE_VERSIONS` в `packages/shared/src/api.ts`). `build:gems` скачивает `src/Data/Skills/{act_dex,act_int,act_str,other,sup_dex,sup_int,sup_str,minion,spectre}.lua` из PoB2 (`dev`) и сохраняет словарь `{ [skillId]: description }` только с непустыми описаниями; при обновлении набора камней в PoB2 ассет нужно перегенерировать (неизвестный `skillId` показывается без описания).

## EBS

- `GET /health` — проверка живости сервиса.
- `GET /api/userscript/poe-ninja-sync.user.js` — Violentmonkey userscript для синхронизации PoB-кода с poe.ninja (без JWT; `Content-Type: application/javascript; charset=utf-8`, `Cache-Control: no-cache`). На странице билда сначала нажимает **Refresh character** (если кнопка доступна и нет cooldown/up-to-date), ждёт завершения обновления и только потом копирует PoB-код; если кнопки нет или обновление не завершилось за 30 с, копирует текущий код как fallback. На `dashboard.twitch.tv` userscript работает как bridge: по `postMessage` от extension iframe открывает poe.ninja в фоновой вкладке через `GM_openInTab({ active: false, insert: true })`, получает результат через GM-хранилище, закрывает вкладку через `tabControl.close()` и возвращает код в форму. Если обновлённый userscript/bridge недоступен (старый userscript, прямой dev-режим), extension откатывается на отдельное popup-окно poe.ninja и прежний транспорт через `window.opener`. Устанавливается один раз по URL, дальше Violentmonkey обновляет его сам по `@downloadURL` (в метаданных также указан `@updateURL` для совместимости; при изменении скрипта нужно поднять `@version`).
- `GET /api/icons/:file` — файл локальной базы иконок (`data/icons/files/<16 hex>.<webp|png|jpg|jpeg|gif>`); `Cache-Control: public, max-age=31536000, immutable`, невалидное имя или отсутствующий файл — `404 NOT_FOUND`. Без JWT.
- `POST /api/build/parse` — `ImportBuildRequest { code, characterName? }` → `BuildDto`. Stateless: декодирует PoB-код (`base64url` + zlib), парсит XML, резолвит иконки через `IconResolver` (дисковый кэш `apps/ebs/data/icon-cache-poe2wiki.json` для poe2wiki и `apps/ebs/data/icon-cache.json` для poe2db; gitignored; `local` читает только `data/icons/manifest.json` без сети и кэша).
  - Ошибки: `400 INVALID_POB_CODE` (некорректный JSON тела, отсутствует `code`, неверный тип `characterName`), `413 POB_TOO_LARGE` (код > 256 КБ, XML > 5 МБ), `422 UNSUPPORTED_TREE_VERSION`.
- `GET /api/tree/:version` — JSON дерева пассивок (gzip через `compression`, `ETag`, `304`, `Cache-Control`); неизвестная версия — `404 UNSUPPORTED_TREE_VERSION`.
- `GET /api/channel/:channelId/builds` — список билдов канала (`BuildListResponse`, сортировка по `updatedAt desc`). Только broadcaster.
- `POST /api/channel/:channelId/builds` — создание билда (`SaveBuildRequest` → `201 ChannelBuildDto`). Только broadcaster. Первый билд канала автоматически становится активным.
- `PUT /api/channel/:channelId/builds/:buildId` — полная замена билда (`SaveBuildRequest` → `200 ChannelBuildDto`); отсутствующие/пустые опциональные поля очищают значение, `showNote` по умолчанию `false`. Только broadcaster.
- `DELETE /api/channel/:channelId/builds/:buildId` — удаление билда (`204`). Если удалён активный билд, активным становится самый свежий по `updatedAt`; если билдов не осталось — активного нет. Только broadcaster.
- `PUT /api/channel/:channelId/builds/:buildId/active` — сделать билд активным (идемпотентно, `200 BuildListResponse`). Только broadcaster.
- `GET /api/channel/:channelId/build` — `BuildDto` активного билда для зрителя (любой валидный JWT этого канала). Код парсится с резолвом иконок, `characterName` берётся из документа. Поле `meta.note` присутствует **только если** `showNote === true`; скрытая заметка в ответ не попадает. Если активного билда нет — `404 NO_BUILD`.
- `GET /api/channel/:channelId/build/code` — `PobCodeDto { code }` активного билда для вкладки PoB Code (любой валидный JWT этого канала). Без парсинга и резолва иконок, `Cache-Control: no-store`. Если активного билда нет — `404 NO_BUILD`.
- `SaveBuildRequest`: `code` (обязателен, ≤ 256 КБ), `characterName?` (≤ 100 символов), `poeNinjaUrl?` (≤ 500 символов, канонический URL билда poe.ninja вида `https://poe.ninja/poe2/builds/<league>/character/<account>/<name>` или `https://poe.ninja/poe2/profile/<account>/<league>/character/<name>`; query/hash отбрасываются, локаль допускается), `note?` (≤ 1000 символов, plain text), `showNote?` (boolean, по умолчанию `false`).
- Валидация при создании/обновлении: сервер сразу парсит `code` (без резолва иконок); при ошибке билд не сохраняется — `400 INVALID_POB_CODE`, `413 POB_TOO_LARGE`, `422 UNSUPPORTED_TREE_VERSION`; ошибки полей формы — `400 INVALID_BUILD_INPUT`. Чужой/несуществующий `buildId` — `404 BUILD_NOT_FOUND`.
- Авторизация: заголовок `x-extension-jwt` (JWT Twitch Extension, HS256, проверка через `node:crypto` по `TWITCH_EXTENSION_SECRET`; проверяются подпись, `exp`, `channel_id` и `role`). Нет/невалидный токен — `401 UNAUTHORIZED`, чужая роль/канал — `403 FORBIDDEN`. Dev-bypass без JWT — только при `NODE_ENV !== 'production'` и `channelId === 'dev'`. В production `TWITCH_EXTENSION_SECRET` обязателен.
- Хранение: MongoDB (Mongoose) — коллекции `builds` (`channelId`, `code`, `characterName?`, `poeNinjaUrl?`, `note?`, `showNote`, `summary`, timestamps) и `channels` (`channelId` unique, `activeBuildId`). Слой доступа — `BuildRepository` (`MongoBuildRepository` / `InMemoryBuildRepository` для тестов и dev без `MONGODB_URI`).
- Общее для всех роутов: неизвестный путь — `404 NOT_FOUND`, внутренняя ошибка — `500 INTERNAL_ERROR`. CORS разрешает `x-extension-jwt` и методы GET/POST/PUT/DELETE.
- Переменные окружения: см. `apps/ebs/.env.example` (`PORT`, `NODE_ENV`, `MONGODB_URI`, `TWITCH_EXTENSION_SECRET`, `ICON_RESOLVER`, `ICONS_BASE_URL`, `LOG_LEVEL`).

### Парсер PoB (`apps/ebs/src/pob/`)

- `decode.ts` — проверка base64url/размера, `zlib.inflateSync` с `maxOutputLength`, проверка `<PathOfBuilding2>`.
- `items.ts` — разбор текста `<Item>`: редкость, имя/база (MAGIC — по списку баз, как в PoB `Item.lua`), свойства (`Energy Shield`, `Armour`, `Charm Slots` и т.п.), `Implicits: N`, очистка модов от тегов и подстановка ролла `min + range * (max - min)`, руны/сокеты/`Grants Skill`, флаги (`Corrupted`, `Twice Corrupted`, `Mirrored`, `Crafted`), активный `ItemSet`; поддерживаемые слоты берутся из общего `ITEM_SLOTS` (`packages/shared/src/slots.ts`) плюс `isWeaponSetSlot` (будущие `Set N`); `parseWeaponSet` возвращает 1-based номер активного набора без схлопывания 3+ в 2; `activeEquippedItemMods` — моды экипировки активного `ItemSet`/weapon set для расчёта числа наборов; отдельно `parseJewelItems` — джевелы из сокетов активной ветки (`Jewel 1…N` в порядке сокетов, включая сокеты, выданные предметами через `Allocates …`).
- `weapon-sets.ts` — `resolveWeaponSetCount`: расширяемая таблица правил `WEAPON_SET_BONUS_RULES` (`Gain an additional Weapon Set` → +1), бонусы от статов выделенных нод и модов экипировки/джевелов, fallback по `<WeaponSetN>` и заполненным слотам `Set N`; число наборов не ограничено тремя.
- `skills.ts` — активный `SkillSet`, `isMain` по `mainSocketGroup`, `isSupport` по `gemId` (`/support/i`), источник `Item:…`/`Tree:…`, `weaponSets` из атрибутов `set1/set2/set3…`.
- `passives.ts` — активный `Spec`: ноды, `AttributeOverride`, `VariantOverride` (имя/статы опции из `tree.json`), `Socket` → `jewelSockets`, `<WeaponSetN nodes>` → `weaponSetNodes` (без jewel sockets), summary (keystones / ascendancy notables / notables / jewel sockets), class/ascend start.
- `stats.ts` — курируемый набор из 41 `<PlayerStat>` (порядок ключей в `CURATED_STAT_KEYS`); в UI статы раскладываются по группам Offense / Defense / Resources / Character, показываются строки/сегменты только с присутствующим ненулевым значением.
- `request.ts` — валидация тела запроса.
- `jewel-sockets.ts` — `resolveAllocatedJewelSockets`: отбор эффективно выделенных джевел-сокетов для `BuildDto.jewels` — ноды из `Spec.nodes` + сокеты, выданные предметами активного `ItemSet` через `Allocates …` (`Voices` → первые N Sinister-сокетов по `aliasPassiveSocket`, `Allocates Zarokh's Gift` → сокет `11184` и т.п.), с итерациями как в PoB. Weapon-set фильтрация (`isSlotActiveInWeaponSet` из `packages/shared/src/slots.ts`) касается только слотов экипировки; jewel sockets всегда активны для всех weapon set.
- `parse.ts` — `collectIconRequests` / `applyIcons` для `items + jewels` (через общие хелперы `allBuildItems` и `itemIconKeyName`: уникат — по имени, остальное — по обычной базе без рунического префикса `Runeforged`/`Runemastered`; для такой базы `queries` — `[обычная база, префиксная база]`, у униката — `[имя, ...базовые кандидаты]`) и портрета персонажа (`characterIconKey(className, ascendancy)` → `meta.iconUrl`).
- `xml.ts`, `xml-types.ts`, `tree-data.ts`, `item-bases.ts`, `util.ts` — XML-парсер (`fast-xml-parser`), загрузка дерева/баз, хелперы.

### Иконки (`apps/ebs/src/icons/icon-resolver.ts`, `cached-icon-resolver.ts`, `poe2wiki-icon-resolver.ts`, `poe2db-icon-resolver.ts`, `local-icon-resolver.ts`, `icon-base.ts`)

- `icon-resolver.ts` — абстракция стратегии: `abstract class IconResolver` (`resolveAll(requests)`, `flush()` — no-op по умолчанию), `IconKind = 'gem' | 'item' | 'character'`, размеченный `IconRequest` и ключи кэша `gemIconKey` / `itemIconKey` / `characterIconKey` (`character:<class>|<ascendancy>`, имена нормализуются: trim, схлопывание пробелов, lower case). `gemIconName` мапит шаблонные minion-гемы на иконку базового гема: `Companion: <существо>` → `Tame Beast`, `Spectre: <существо>` → `Bind Spectre`, `Soul Crystal: <существо>` → `His Grave Command` (используется и в рантайме — ключ/запрос, и при сборке базы; отображаемое имя гема не меняется). `create-icon-resolver.ts` — фабрика `createIconResolver(kind, logger?, { iconsBaseUrl?, manifestPath? })` по `ICON_RESOLVER` (`poe2wiki` по умолчанию | `poe2db` | `local` | `none`).
- `local-icon-resolver.ts` — `LocalIconResolver` (`ICON_RESOLVER=local`): читает `data/icons/manifest.json` один раз при создании и отдаёт абсолютные URL `<ICONS_BASE_URL>/api/icons/<file>` (при пустом `ICONS_BASE_URL` — `/api/icons/<file>`). Только локальная база, без сети и без фолбэков: отсутствующий ключ → `null`; отсутствующий/битый манифест → предупреждение в лог и пустая база (все иконки `null`). `icon-base.ts` — общий формат базы (`ICON_MANIFEST_VERSION`, `iconFileId`/`iconFileName`/`iconEntryFileName`, `readIconManifest`, `iconPublicUrl`, пути `data/icons/`), используемый сборкой, резолвером и роутом `/api/icons`.
- `cached-icon-resolver.ts` — `abstract class CachedIconResolver extends IconResolver`: общий дисковый кэш (`key → URL | null`, `null` = негативный кэш), ленивая загрузка/последовательная запись (`flush()`), дедупликация запросов в батче; подклассы реализуют `resolvePending(requests)` и возвращают `IconOutcome { icon, cacheable }` — transient-ошибки (таймауты, 429, сеть) не кэшируются, а при `enabled: false` результаты в кэш не записываются (резолв идёт без сети и без записи).
- `poe2wiki-icon-resolver.ts` — реализация `Poe2WikiIconResolver` (по умолчанию): кэш `apps/ebs/data/icon-cache-poe2wiki.json` (отдельный от poe2db, формат `{ version, entries }`), MediaWiki API `https://www.poe2wiki.net/api.php` (`format=json&formatversion=2`), таймаут 10 с, до 3 попыток, последовательные запросы с паузой ~1 с (Cloudflare rate limit). Кандидаты из `queries` запрашиваются батчами по 50: `prop=images&imlimit=max&redirects=1` (список файлов страницы) → выбор файла (`selectGemIconFile`: `<Name> skill icon.png` → `<Name> inventory icon.png` → `<Name> (<...>) inventory icon.png` → `<Name> <variant> skill icon.png` → тир-фолбэк `<Base> I inventory icon.png` для `<Base> II|III|IV|V`; `selectItemIconFile`: `<Name> inventory icon.png`); если иконка не нашлась — `prop=revisions` (wikitext, общий батч для item и gem) и фолбэк по полю `inventory_icon` из infobox `{{Item}}` (`|inventory_icon = Ancestor Tower Shield` → `Ancestor Tower Shield inventory icon.png`; покрывает переименованные/переиспользуемые иконки баз, например `Tawhoan Tower Shield`, `Ornate Mitts`; рунические варианты `Runeforged …`/`Runemastered …` ищутся по обычной странице базы — `Runeforged Feathered Raiment` → `Feathered Raiment` → `Mystic Raiment inventory icon.png`, исходное имя с префиксом остаётся запасным кандидатом), для камней дополнительно фолбэк по `metadata_id` (`SupportGemBrutalityThree` → `Brutality I inventory icon.png`); затем `prop=imageinfo&iiprop=url&redirects=1` для выбранных файлов. Прямые URL картинок — `poe2wikiFileUrl`: `https://www.poe2wiki.net/images/<md5[0]>/<md5[0..1]>/<encoded>`, где `encoded` — имя файла (пробелы → `_`), закодированное `encodeURIComponent` с дополнительной заменой `'` → `%27`, `(` → `%28`, `)` → `%29`; `md5` считается от имени файла с `_`; фронтенд грузит их напрямую. Если все кандидаты отсутствуют на вики — `null` в негативный кэш; при сетевой ошибке/429/HTML-челлендже — `null` без кэширования. Файл кэша версионированный: при изменении алгоритма резолвера версия увеличивается (сейчас `3`), старые записи (включая легаси-файл без версии) игнорируются и переразрешаются; легаси-кэш poe2db считается версией `1` и мигрирует при первой записи.
- Портрет персонажа (`kind: 'character'`, ключ `character:<class>|<ascendancy>`) в `Poe2WikiIconResolver` резолвится статически из карт `ASCENDANCY_PORTRAITS`/`CLASS_PORTRAITS` (`File:<Name> portrait.png`, например `Master-at-Arms portrait.png`; приоритет — асценданси, иначе класс, иначе `null`) без сетевых запросов и резолвится даже при `enabled: false`; результат (включая `null`) пишется в общий кэш только при `enabled: true` (при `enabled: false` — резолвится без записи в кэш).
- `poe2db-icon-resolver.ts` — реализация `Poe2DbIconResolver` (альтернатива, `ICON_RESOLVER=poe2db`): кэш `apps/ebs/data/icon-cache.json`, таймаут 5 с, до 3 попыток, конкурентность 4.
- Источник poe2db — страницы `https://poe2db.tw/us/<Slug>` (slug: без апострофов, пробелы → `_`): активные камни — `img.gemSkill`, саппорты/lineage — `skillicons/support/4k/...`, иначе `og:image`; предметы — `og:image` с `2DItems`, иначе первая картинка `cdn.poe2db.tw/image/Art/2DItems/...`. Для уникатов пробуются имя, затем base type. Скрытые базы PoB вида `… One Handed` / `… Two Handed` (например, `Energy Blade One Handed` / `Energy Blade Two Handed`) не имеют отдельной страницы: при 404 резолвер запрашивает родительскую страницу (`Energy Blade`) и берёт иконку из вкладки, у которой в свойствах предмета есть `One Hand…` / `Two Hand…` (`extractItemIconVariant`). Страницы `Runeforged …`/`Runemastered …` уже отдают ту же иконку, что и обычная база, поэтому алгоритм poe2db не меняется; общие `queries` сохраняют префиксное имя запасным кандидатом (нужно для баз вроде `Elegant Focus`, у которых обычная страница — 404). При неудаче `iconUrl: null` (UI показывает плейсхолдер).
- Портрет персонажа в `Poe2DbIconResolver` резолвится статически из карт `ASCENDANCY_ICONS`/`CLASS_ICONS` (база `cdn.poe2db.tw/image/Art/2DArt/UIImages/Common/`; приоритет — асценданси, иначе класс, иначе `null`) через общий `resolveAll`, без сетевых запросов; результат (включая `null`) пишется в общий кэш только при `enabled: true`. Резолвится даже при `enabled: false` — это read-only/no-network режим только для gem/item (без записи в кэш).
- Иконки нод дерева на Canvas не используются: ноды рисуются цветными точками по типу (иконки загружались с `cdn.poe2db.tw` из `tree.json`, но убраны по требованию).
- Портрет класса/ассенданси в шапке `BuildPanel` приходит с EBS в `meta.iconUrl` (резолвится в `parseBuild` через переданный `IconResolver`; без резолвера `iconUrl` остаётся `null`); при `null` или ошибке загрузки `<img>` не показывается (общий хелпер `core/icon-fallback.ts` `IconFallback` также используется в `ItemSlot` и `GemsTab`).

## Текущий статус

- **M0 — Скелет**: monorepo, Angular-приложение, EBS-приложение, пакет общих типов.
- **M1–M3 — UI на моках**: оболочка оверлея (Twitch helper, safe zones, прозрачность; кнопка BUILD и панель по центру левого края — `left: 16px; top: 50%; transform: translateY(-50%)`, вне unsafe-зон верхнего, нижнего и правого краёв iframe; панель с изменяемым размером — `resize: both`, размер по умолчанию `min(840px, calc(100vh - 80px - 32px)) × min(780px, calc(100vw - 80px - 32px))`), 4 вкладки (Gear / Gems / Passives / Stats), Canvas-дерево пассивок (pan/zoom, тултипы, подсветка выделенных, легенда включая `Weapon set` с цветами наборов, авто-подгонка вида при изменении размера панели через `ResizeObserver` до ручного pan/zoom; дерево всегда открыто на вкладке Passives, без иконок), списки Ascendancy / Keystones (Jewel Sockets не показываются), ряд джевелов 1×1 в Gear (как кольца, кликабельны), переключатель weapon set I/II/III (и далее по числу наборов билда), портрет класса/ассенданси в шапке, редизайн Stats (строки с сегментами, группы Offense / Defense / Resources / Character), переключатель mock-билдов в шапке, мок из реального PoB-билда.
- **M4 — EBS-парсер + REST**: декодирование PoB-кода, парсинг в `BuildDto`, `POST /api/build/parse`, `GET /api/tree/:version`, `IconResolver` с дисковым кэшем, тесты на фикстуре (`pob.test.ts` — 25, `icons.test.ts` — 20, `routes.test.ts` — 6; 51 тест M4, всего с `builds.test.ts` M5 — 60 тестов).
- **M5 — Несколько билдов на канал**: CRUD билдов (`/api/channel/:channelId/builds`), активный билд канала, заметка с чекбоксом «показывать зрителям» (по умолчанию скрыта и не отдаётся в viewer API), Build Manager в Config view (полный CRUD и переключение активного), Live Config в dashboard view (редактирование текущего активного билда), в форме Save недоступен при невалидной форме или без изменений относительно исходных значений (`hasChanges`/`canSave`), поля и кнопки блокируются на время сохранения, авторизация по Twitch JWT, хранение в MongoDB (in-memory в dev).
- **M6/M7 — деплой/Hosted Test/ревью**: Docker-образы EBS и web (nginx + статика + прокси `/api`), `docker-compose.yml` (web + cloudpub + EBS + MongoDB), публикация в GHCR по тегу `v*` и zip-артефакт расширения (GitHub Actions), `DEPLOY.md` с инструкцией Hosted Test (настройки/манифест Twitch-расширения задаются в Dev Console; отдельного `manifest.json` в репозитории нет) и allowlist-доменами — готово; дальше — загрузка zip в Twitch Files, Hosted Test на канале и ревью (M7).
