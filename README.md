# PoE2 Twitch Extension

Twitch Extension (**Overlay / Video — Fullscreen**) для просмотра билда персонажа Path of Exile 2 прямо на стриме.

Источник данных — **PoB2-код** (экспорт из [Path of Building Community для PoE2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2), MIT): без GGG API и OAuth.

Полный план разработки — в [PLAN.md](./PLAN.md).

## Структура (npm workspaces)

```
apps/
  extension/        # Angular 22 (overlay: Gear / Gems / Passives / Stats; в M5 — config/live config)
  ebs/              # Extension Backend Service: Node.js + TypeScript + Express (парсер PoB, REST, иконки)
packages/
  shared/           # общие типы и DTO (билд, предмет, камень, пассивки, дерево, API)
data/
  tree/1_0.json     # урезанное дерево пассивок PoB2 (nodes/edges/groups/constants/classes)
  item-bases.json   # список базовых типов предметов PoB2 (для MAGIC-предметов)
scripts/
  build-tree-data.mjs   # генератор data/tree/<version>.json
  build-item-bases.mjs  # генератор data/item-bases.json
```

## Требования

- Node.js 26+ (проверено на v26.15.1)
- npm 11+

## Быстрый старт

```bash
npm install

# Frontend (Angular dev server, http://localhost:4200)
npm run start:extension

# Backend (EBS, http://localhost:3000)
npm run start:ebs
```

Dev-режим фронтенда: если Twitch helper недоступен или `onAuthorized` не пришёл за ~1,5 с, `TwitchService` переходит в mock-режим (`channelId = 'dev'`) и показывает `MOCK_BUILD` (реальный PoB-билд из фикстуры). В dev-режиме в шапке панели доступно переключение между mock-билдами (`mock/mock-builds.ts`: `blood-mage` и `chayula`), стартовый можно задать через `?mock=<id|номер>`. Дерево пассивок грузится лениво из `apps/extension/public/tree/1_0.json` (копия `data/tree/1_0.json`).

## Сборка и тесты

```bash
npm run build            # shared -> ebs -> extension
npm run build:shared
npm run build:ebs
npm run build:extension

npm test                 # тесты EBS (node:test + tsx --test) на фикстуре PoB-кода
```

## Генерация ассетов

```bash
npm run build:tree       # data/tree/1_0.json + apps/extension/public/tree/1_0.json (из PoB2, ветка dev)
npm run build:bases      # data/item-bases.json (из src/Data/Bases/*.lua PoB2)
```

`build:tree` по умолчанию качает `1_0`; версия передаётся аргументом (`node scripts/build-tree-data.mjs 1_0`). Поддерживаемая версия дерева — `1_0` (см. `SUPPORTED_TREE_VERSIONS` в `packages/shared/src/api.ts`).

## EBS

- `GET /health` — проверка живости сервиса.
- `POST /api/build/parse` — `ImportBuildRequest { code, characterName?, poeNinjaUrl? }` → `BuildDto`. Stateless: декодирует PoB-код (`base64url` + zlib), парсит XML, резолвит иконки через `IconResolver` (кэш `apps/ebs/data/icon-cache.json`, gitignored).
  - Ошибки: `400 INVALID_POB_CODE` (некорректный JSON тела, отсутствует `code`, неверный тип `characterName`), `413 POB_TOO_LARGE` (код > 256 КБ, XML > 5 МБ), `422 UNSUPPORTED_TREE_VERSION`, `422 INVALID_POE_NINJA_URL` (URL должен указывать на `poe.ninja`).
- `GET /api/tree/:version` — JSON дерева пассивок (gzip через `compression`, `ETag`, `304`, `Cache-Control`); неизвестная версия — `404 UNSUPPORTED_TREE_VERSION`.
- Общее для всех роутов: неизвестный путь — `404 NOT_FOUND`, внутренняя ошибка — `500 INTERNAL_ERROR`.
- Переменные окружения: см. `apps/ebs/.env.example` (`PORT`, `NODE_ENV`; `MONGODB_URI` понадобится в M5).

### Парсер PoB (`apps/ebs/src/pob/`)

- `decode.ts` — проверка base64url/размера, `zlib.inflateSync` с `maxOutputLength`, проверка `<PathOfBuilding2>`.
- `items.ts` — разбор текста `<Item>`: редкость, имя/база (MAGIC — по списку баз, как в PoB `Item.lua`), свойства (`Energy Shield`, `Armour`, `Charm Slots` и т.п.), `Implicits: N`, очистка модов от тегов и подстановка ролла `min + range * (max - min)`, руны/сокеты/`Grants Skill`, флаги (`Corrupted`, `Twice Corrupted`, `Mirrored`, `Crafted`), активный `ItemSet`; отдельно `parseJewelItems` — джевелы из сокетов активной ветки (`Jewel 1…N` в порядке сокетов).
- `skills.ts` — активный `SkillSet`, `isMain` по `mainSocketGroup`, `isSupport` по `gemId` (`/support/i`), источник `Item:…`/`Tree:…`.
- `passives.ts` — активный `Spec`: ноды, `AttributeOverride`, `VariantOverride` (имя/статы опции из `tree.json`), `Socket` → `jewelSockets`, summary (keystones / ascendancy notables / notables / jewel sockets), class/ascend start.
- `stats.ts` — курируемый набор из 41 `<PlayerStat>` в порядке отображения.
- `request.ts` — валидация тела запроса и `poeNinjaUrl`.
- `xml.ts`, `xml-types.ts`, `tree-data.ts`, `item-bases.ts`, `util.ts` — XML-парсер (`fast-xml-parser`), загрузка дерева/баз, хелперы.

### Иконки (`apps/ebs/src/icons/icon-resolver.ts`)

- Ключи кэша: `gem:<nameSpec>`, `item:<имя униката или base type>`; на диске — `apps/ebs/data/icon-cache.json` (`null` = негативный кэш).
- Источник — страницы `https://poe2db.tw/us/<Slug>` (slug: без апострофов, пробелы → `_`): активные камни — `img.gemSkill`, саппорты/lineage — `skillicons/support/4k/...`, иначе `og:image`; предметы — `og:image` с `2DItems`, иначе первая картинка `cdn.poe2db.tw/image/Art/2DItems/...`.
- Таймаут 5 с, до 3 попыток, конкурентность 4, негативный кэш; при неудаче `iconUrl: null` (UI показывает плейсхолдер). Для уникатов пробуются имя, затем base type.
- Иконки нод дерева на Canvas не используются: ноды рисуются цветными точками по типу (иконки загружались с `cdn.poe2db.tw` из `tree.json`, но убраны по требованию).

## Текущий статус

- **M0 — Скелет**: monorepo, Angular-приложение, EBS-приложение, пакет общих типов.
- **M1–M3 — UI на моках**: оболочка оверлея (Twitch helper, safe zones, прозрачность), 4 вкладки (Gear / Gems / Passives / Stats), Canvas-дерево пассивок (pan/zoom, тултипы, подсветка выделенных; дерево всегда открыто на вкладке Passives, без иконок), списки Keystones / Ascendancy / Jewel Sockets, ряд джевелов 1×1 в Gear (как кольца, кликабельны), мок из реального PoB-билда.
- **M4 — EBS-парсер + REST**: декодирование PoB-кода, парсинг в `BuildDto`, `POST /api/build/parse`, `GET /api/tree/:version`, `IconResolver` с дисковым кэшем, 24 теста на фикстуре (парсер, роуты, иконки).
- **M5 — Связка с EBS + Config/Live Config**, **M6/M7 — деплой/manifest/ревью** — следующие этапы.
