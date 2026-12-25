# План разработки: Twitch-оверлей билда PoE2 на данных Path of Building

## 1. Цель и рамки
Twitch-расширение типа **Video Overlay (Fullscreen)** для Path of Exile 2: зритель открывает панель прямо на стриме и смотрит **экипировку, камни умений, дерево пассивок и характеристики** билда стримера. Источник данных — **PoB2-код** (Path of Building Community для PoE2, MIT), без GGG API и OAuth.

Текущий объём (после пивота):
- **Сначала UI на моках** (M1–M3): оболочка оверлея, 4 вкладки (Gear / Gems / Passives / Stats), полное дерево пассивок (Canvas), данные для моков — из вашего реального PoB-кода.
- **Затем EBS-парсер** (M4): декодирование PoB-кода, XML-парсинг, REST, резолв и кэш иконок.
- **M5** (подключение к EBS, Config/Live Config со вставкой raw-кода и необязательными именем персонажа / ссылкой на poe.ninja), **M6/M7** (деплой, manifest, hosted test, ревью) — следующие этапы, в текущую реализацию не входят.

## 2. Что подтверждено на вашем PoB-коде (факты)
Декодировано: `base64url → zlib inflate` → XML 54 КБ, корень `<PathOfBuilding2>` (код ~14,4 КБ).

- **Build**: `className="Witch"`, `ascendClassName="Blood Mage"`, `level="96"`, `mainSocketGroup="8"`, `targetVersion="0_1"`.
- **PlayerStat**: 118 значений (`Life=3112`, `EnergyShield=4458`, `Mana=769`, `Spirit=158`, `Str/Dex/Int=77/52/159`, `TotalDPS=94588`, `CombinedDPS=94588`, `CritChance=46.35`, `CritMultiplier=5.36`, `TotalEHP=18811`, `Armour=307`, `Evasion=9`, резисты `75/75/75/62` и др.).
- **Items**: 20 `<Item>`, 14 занятых слотов в активном `ItemSet` (`Weapon 1`, `Weapon 1 Swap`, `Helmet`, `Body Armour`, `Gloves`, `Boots`, `Amulet`, `Ring 1/2`, `Belt`, `Charm 1–3`, `Flask 1`). Внутри — clipboard-текст PoE2: `Rarity`, имя, база, свойства (`Energy Shield`, `Armour`, `Spirit`, `Charm Slots`), `Rune:`, `Sockets: S S`, `Implicits: N`, моды с `{tags:…}{prefix}{range:…}(min-max)…`, флаги `Corrupted/Twice Corrupted/Crafted`, дочерние `<ModRange>`.
- **Skills**: 11 групп, 58 `<Gem>` (`nameSpec`, `gemId`, `skillId`, `level`, `quality`, `enabled`); у групп есть `mainActiveSkill`, `slot`, `source` (`Item:16:…`, `Tree:8415`). Главная группа — 8-я (Bonestorm).
- **Tree**: `<Spec treeVersion="1_0" ascendancyInternalId="Witch2" nodes="…">` — 147 нод, **все найдены в `tree.json`**: 3 keystone, 5 ascendancy-notable, 25 notable, 5 jewel sockets, 32 attribute, 1 class start, 1 ascendancy start, 75 прочих (в т.ч. 7 variant-нод с `VariantOverride`, 8 switchable-нод с выбранными опциями и 16 `freeAllocate`). `<Overrides>` содержит 7 `VariantOverride` (татуировки, Clan Relics, Venom Draught, Karui Lesson, Goddess of Justice) и `AttributeOverride` (какие attribute-ноды стали Str/Dex/Int). `<Sockets>` — 5 джевелов в сокетах. `masteryEffects` пуст.
- **Иконки**: в PoB-данных URL картинок нет. Проверено: страницы **poe2db.tw** (`poe2db.tw/us/<Slug>`) отдают `cdn.poe2db.tw/image/...webp` для предметов (все 20), камней (45/47 по имени, остальные 2 — lineage-саппорты, тоже находятся по slug), а иконки нод дерева доступны как `cdn.poe2db.tw/image/<icon из tree.json>.webp` (131/147 выделенных нод; 16 — служебные `bonusicons`). Иконки нод в UI не используются (см. §8).
- **`tree.json` 1_0**: 5459 нод, 6460 рёбер, 2042 группы с координатами, `constants.orbitRadii/orbitAnglesByOrbit`; позиция ноды: `x = group.x + sin(angle)*r`, `y = group.y − cos(angle)*r`, где `angle = orbitAnglesByOrbit[orbit][orbitIndex]`, `r = orbitRadii[orbit]`. Облегчённая версия — 1,77 МБ JSON (~334 КБ gzip).
- **Ограничение Twitch**: PoB-код ~14 КБ не влезает в configuration segment (лимит 5 КБ) → хранить билд нужно в EBS по `channelId`.

## 3. Архитектура после пивота
```
Twitch (Video Overlay iframe)
  └─ Angular 22 (standalone, signals, OnPush, zoneless)
        ├─ TwitchService (Twitch.ext: onAuthorized, onVisibilityChanged, onContext)
        ├─ BuildStore / BuildApiService (fetch с JWT; mock-режим вне Twitch)
        ├─ UI: панель, вкладки Gear / Gems / Passives (дерево Canvas) / Stats
        └─ статика: `public/tree/1_0.json` (копия `data/tree/1_0.json`, лениво при открытии дерева)
              │ connect-src (EBS) + img-src (cdn.poe2db.tw)
              ▼
EBS (Node 26 + TS + Express)
  ├─ POST /api/build/parse   raw PoB-код → BuildDto (stateless)
  ├─ GET  /api/tree/:version → облегчённое дерево (gzip, ETag)
  ├─ IconResolver: poe2db → URL иконки, дисковый кэш
  └─ (M5) MongoDB + Mongoose: билд по channelId (код, имя персонажа, ссылка poe.ninja), JWT-проверка Twitch
```
GGG OAuth и `api.pathofexile.com` — убираем.

## 4. Общие типы (`packages/shared`)
Добавить зависимость `@poe2-twitch/shared` в оба приложения (npm workspaces).

- `build.ts`:
  - `BuildDto { meta, stats, items, jewels, weaponSet, skillGroups, passives }`
  - `BuildMetaDto { className, ascendancy, level, mainSkillGroup, mainSkillName, treeVersion, characterName?, poeNinjaUrl? }`
  - `StatDto { key, value }` + курируемые группы в UI (Offense / Defense / Resources / Attributes)
  - `ItemDto { slot, rarity, name, baseType, itemLevel, quality, levelReq, corrupted, twiceCorrupted, mirrored, crafted, properties[], implicits[], explicits[], runes[], sockets, grantsSkills[], iconUrl, rawText }`; джевелы в `jewels` (`slot: Jewel 1…N`, в порядке сокетов активной ветки)
  - `SkillGroupDto { index, label, enabled, isMain, source?, slot?, gems: GemDto[] }`, `GemDto { name, gemId, skillId, variantId, level, quality, enabled, isSupport, iconUrl }`
  - `PassivesDto { allocatedNodeIds[], classStartNodeId, ascendStartNodeId, attributeOverride, variantOverrides[], jewelSockets[{nodeId,itemId}], summary { keystones[], ascendancyNotables[], notables[], jewelSockets[] } }`
- `tree.ts`: `TreeDataDto { version, bounds, constants, classes, groups, nodes, edges }`, `TreeNodeDto { id, name, stats[], x, y, group, orbit, flags, ascendancyName?, classesStart?, icon?, options? }`, `TreeEdgeDto [a, b, orbit]`.
- `api.ts`: контракты запросов/ответов и коды ошибок (`INVALID_POB_CODE`, `POB_TOO_LARGE`, `UNSUPPORTED_TREE_VERSION`, `INVALID_POE_NINJA_URL`, `NO_BUILD`, `NOT_FOUND`, `INTERNAL_ERROR`), `SUPPORTED_TREE_VERSIONS = ['1_0']`, `MAX_POB_CODE_BYTES = 256 КБ`; `ImportBuildRequest { code, characterName?, poeNinjaUrl? }` — `code` обязателен, остальные поля необязательны.

## 5. Данные дерева: скрипт и формат
- `scripts/build-tree-data.mjs` (npm script `build:tree`): скачивает `src/TreeData/<ver>/tree.json` из `PathOfBuildingCommunity/PathOfBuilding-PoE2` (ветка `dev`, версия по умолчанию `1_0`), считает координаты нод по формуле PoB, собирает: `nodes` (имя, статы, координаты, флаги keystone/notable/jewel/attribute/ascendancy/multiple-choice/switchable, `ascendancyName`, `classesStart`, `icon`, `options` для variant/attribute/switchable нод), `edges` (уникальные неориентированные `[a,b,orbit]`), `groups` (x,y), `constants`, `classes`. Результат пишется в `data/tree/1_0.json` (коммитим в репозиторий) и копируется в `apps/extension/public/tree/1_0.json` (ассет для mock-режима); в README — как перегенерировать.
- Файл читают и EBS (для классификации нод), и фронтенд (через `GET /api/tree/1_0` или как ассет; в mock-режиме — из `public/tree/`).
- Поддерживаем только `1_0`; для других версий — ошибка `UNSUPPORTED_TREE_VERSION` (в репозитории PoB есть `0_1…0_5`, `1_0` — актуальная).

## 6. EBS: парсер PoB и REST (M4)
Зависимости: `fast-xml-parser` (настройки: `ignoreAttributes: false`, `attributeNamePrefix: ''`, `parseTagValue: false`, `parseAttributeValue: false`, `trimValues: false`, `isArray` для повторяющихся тегов).

- `pob/decode.ts`: проверка base64url и размера (≤ 256 КБ кода), `zlib.inflateSync` с `maxOutputLength` (~5 МБ), проверка `<PathOfBuilding2>`.
- `pob/items.ts`: разбор raw-текста предмета: `Rarity`, имя/база (UNIQUE/RARE — имя + база; MAGIC — одна строка полного имени, база определяется по `data/item-bases.json`, как в PoB `Item.lua`; NORMAL — имя = база), свойства, `Implicits: N` (следующие N строк — имплиситы, включая `{enchant}{rune}`), остальные строки — эксплиситы; очистка модов от `{tags:…}`, `{prefix}`, `{suffix}`, `{fractured}`, `{range:…}`, `{enchant}`, `{rune}`; подстановка ролла `min + range*(max−min)` (округление до целого, если min/max целые); служебные строки (`Unique ID`, `Prefix:`, `Suffix:`, `LevelReq`, `Quality`, `Sockets`, `Rune:`, `Corrupted` и т.п.) — в соответствующие поля; склейка строк-продолжений; `Grants Skill:` собирается в `grantsSkills` и остаётся в тексте мода; активный `ItemSet` по `activeItemSet`; пустые слоты пропускаем; `parseJewelItems` разбирает джевелы из `<Socket itemId>` активной ветки в `BuildDto.jewels` (`Jewel 1…N`).
- `pob/skills.ts`: активный `SkillSet`; `isMain = index === mainSocketGroup`; `isSupport` по `gemId` (`/support/i`); источник из `source` (`Item:…`, `Tree:…`) для бейджей «от предмета/дерева».
- `pob/passives.ts`: `Spec` активной ветки (`activeSpec`), `nodes`, `attributeOverride`, `VariantOverride` → имя/статы выбранной опции из `tree.json` (`options[].effectId`), `Socket` → `jewelSockets`; классификация и summary по `tree.json`; class start — нода, у которой `classesStart` содержит `className`.
- `pob/stats.ts`: `PlayerStat` → `StatDto[]`; курируемый набор из 41 ключа в порядке отображения (Offense: `CombinedDPS/TotalDPS/AverageHit/Speed/HitSpeed/CritChance/CritMultiplier/HitChance`; Defense: `Armour/Evasion/Ward/TotalEHP/PhysicalMaximumHitTaken/…MaximumHitTaken/FireResist…ChaosResist/…OverCap/EffectiveBlockChance/EffectiveSpellSuppressionChance/EffectiveMovementSpeedMod`; Resources: `Life/EnergyShield/Mana/Spirit/SpiritUnreserved/LifeRegenRecovery/ManaRegenRecovery`; Attributes: `Str/Dex/Int/PowerChargesMax/FrenzyChargesMax/EnduranceChargesMax`). `CritMultiplier` показываем как `5.36x`.
- `icons/`: `IconResolver` — кэш `apps/ebs/data/icon-cache.json` (gitignored), ключ → URL; промах → запрос страницы `poe2db.tw/us/<Slug>` (уникаты/базы — по имени/базе, магические/редкие — по базе, камни — по имени), извлечение иконки: активный камень — `img.gemSkill`, саппорт/lineage — `skillicons/support/4k/...` или `og:image`; таймаут 5 с, до 3 ретраев, конкурентность 4, негативный кэш; при неудаче `iconUrl: null` (UI покажет плейсхолдер).
- Роуты (`apps/ebs/src/app.ts`): `POST /api/build/parse` (`ImportBuildRequest` → `BuildDto`; `characterName` и `poeNinjaUrl` валидируются и попадают в `meta`), `GET /api/tree/:version` (gzip, ETag, 404), `/health` остаётся. Ошибки: `400 INVALID_POB_CODE` (в т.ч. некорректный JSON тела), `413 POB_TOO_LARGE` (код > 256 КБ, XML > 5 МБ или тело запроса > 1 МБ), `422 UNSUPPORTED_TREE_VERSION`, `422 INVALID_POE_NINJA_URL`; неизвестный роут — `404 NOT_FOUND`, внутренние ошибки — `500 INTERNAL_ERROR`. CORS — как сейчас; JWT-проверка появится в M5.
- Тесты (`node:test` + `tsx --test`, 24 теста: `pob.test.ts`, `icons.test.ts`, `routes.test.ts`): фикстура с вашим PoB-кодом; проверки: декодирование и лимиты, валидация запроса/`poeNinjaUrl`, 20 предметов в XML / 14 слотов в DTO, 11 групп / 58 камней, 147 нод, 3 keystone / 5 ascendancy / 25 notable, корректность модов с range (в т.ч. MAGIC-базы), иконки и кэш, роуты (`/health`, parse, коды ошибок, tree gzip/ETag/304/404).

## 7. Frontend: оверлей (M1–M3, сначала на моках)
- `index.html`: **первым** `<script src="https://extension-files.twitch.tv/helper/v1/twitch-ext.min.js"></script>` (без async/defer), без inline-скриптов и inline-обработчиков.
- `app.config.ts`: `provideZonelessChangeDetection()`, `provideBrowserGlobalErrorListeners()`, `provideHttpClient()`. В Angular 22 `FetchBackend` используется по умолчанию, `withFetch()` deprecated и не нужен. Все компоненты — standalone, `ChangeDetectionStrategy.OnPush`, signals (`signal/computed`), `input()/output()`.
- `core/`: `TwitchService` (`Twitch.ext.onAuthorized` → `{ token, channelId, userId }`; `onVisibilityChanged`; `onContext`; dev-fallback: если авторизации нет за ~1,5 с или `Twitch.ext` недоступен → `channelId = 'dev'`, mock-режим), `BuildApiService`, `BuildStore` (build, loading, error, activeTab, selectedItem, panelOpen, tree, treeLoading, treeError). Иконки приходят с EBS в полях `iconUrl` (предметы/камни); отдельного `IconUrl` helper на фронтенде нет.
- Оболочка: корень `pointer-events: none`, `pointer-events: auto` только у кнопки-триггера и панели; фон прозрачный (убрать тёмный фон из `styles.scss`); безопасные зоны Twitch: сверху `max(90px, 12vh)`, снизу `80px`, справа `80px`; панель слева, кнопка-триггер слева по центру/внизу над safe zone; скрытие по `onVisibilityChanged`.
- Компоненты:
  - `BuildPanel`: шапка (имя персонажа, если задано, иначе класс/ассенданси; класс, ассенданси, уровень, основной скилл; ссылка на poe.ninja, если задана), вкладки **Gear / Gems / Passives / Stats**, закрытие.
  - `GearTab` + `ItemSlot` + `ItemTooltip`: сетка по схеме пользователя (12 треков `2fr 2fr + 8×1fr + 2fr 2fr` × 8 рядов, квадратная область 1:1, доска до 620px): Weapon 1 и Weapon 2 (2×4) по бокам, шлем 2×2, броня 2×3, перчатки/сапоги 2×2, пояс 2×1, амулет и кольца 1×1 (Ring 3 — над левым кольцом), фляги 2×1 внизу по бокам, между ними чармы в 6 полуколонках (по 3 в ряд, Charm 4–6 переносятся во второй ряд); под доской — ряд джевелов 1×1 (как кольцо, до 8 в ряд), кликабельных как остальные слоты; над оружием — переключатели weapon set I/II (23×38, активная светлее), переключают `Weapon 1 ↔ Weapon 1 Swap` и `Weapon 2 ↔ Weapon 2 Swap`. Пустые слоты приглушены; иконка с fallback-плейсхолдером; рамка/фон по редкости (Normal/Magic/Rare/Unique); клик/наведение → тултип: свойства, имплиситы, эксплиситы (синим для магических/редких, коричневым для уникатов), руны, сокеты, флаги (Corrupted и т.п.). На тач-устройствах — закрепление по клику.
  - `GemsTab`: группы камней, главная группа выделена; активный камень крупно + саппорты; бейджи уровня/качества, `disabled` приглушён, бейдж источника (`Item`/`Tree`).
  - `StatsTab`: карточки статов (Offense / Defense / Resources / Attributes).
  - `PassivesTab`: дерево пассивок открыто всегда (кнопки Open/Hide full tree нет), под ним списки Keystones / Ascendancy / Jewel Sockets (с выбранными опциями вариантов/атрибутов); список Notables не показывается. Дерево грузится лениво при открытии вкладки Passives (`tree/1_0.json`).
  - `PassiveTreeView` (**Canvas 2D**, вкладка Passives): рёбра (прямые + дуги по правилам PoB `BuildConnector`: `orbit != 0` и радиус существует → дуга; та же группа/орбита при `orbit == 0` → дуга по орбите; иначе прямая), ноды — цветные точки по типу (иконки не используются), выделенные — золотым, остальные приглушены; pan (drag) и zoom (wheel), DPR-aware; старт — fit по bounding box выделенных нод, кнопки «Fit build» / «Fit all» / «Reset»; hit-test по координатам, hover/click → HTML-тултип (имя, тип, статы, выделена ли, выбранная опция варианта/атрибута).
- Mock-данные: `mock/mock-build.ts` — реальные значения из вашего билда (статы, 14 слотов / 14 предметов, 5 джевелов, 11 групп / 58 камней, 147 нод, overrides, сокеты, реальные URL иконок poe2db для наглядности), заполненные `characterName` и `poeNinjaUrl` для демонстрации шапки, + `public/tree/1_0.json` (копия `data/tree/1_0.json`) как ассет для mock-режима.

## 8. Иконки: стратегия
- В PoB иконок нет; **poe2db.tw** проверен и даёт иконки предметов, камней и нод дерева (в отличие от trade2 API с жёстким rate limit).
- EBS резолвит URL по имени/базе/каме и кэширует на диск; фронтенд грузит `<img>` иконок предметов и камней напрямую с `cdn.poe2db.tw` (lazy, fallback при ошибке). Для Twitch Review понадобится добавить `cdn.poe2db.tw` в **Allowlist for Image Domains** (M6); альтернатива — проксирование через EBS, если ревью потребует.
- Иконки нод дерева пассивок на фронтенде не используются (ноды рисуются цветными точками по типу, описание — в тултипе). Поле `icon` в `tree.json` остаётся для возможного использования в будущем.

## 9. Этапы и критерии приёмки
- **M1 — Shared DTO + оболочка оверлея + Gear**: типы в `packages/shared`, mock-DTO, Twitch helper, `TwitchService` с dev-fallback, прозрачная оболочка с safe zones, панель и вкладки, сетка слотов и тултип предмета. ✔ зритель (или dev-режим) открывает панель и видит экипировку с деталями.
- **M2 — Gems + Passives + Stats**: группы камней, списки пассивок, карточки статов. ✔ вкладки Gems, Passives и Stats работают на моках.
- **M3 — Полное дерево пассивок**: скрипт `build:tree`, ассет `data/tree/1_0.json`, Canvas-дерево с pan/zoom/тултипами/подсветкой (без иконок; дерево всегда открыто на вкладке Passives). ✔ дерево интерактивно, выделенные ноды видны, тултипы с name/stats.
- **M4 — EBS-парсер + REST**: декодирование, парсинг, `POST /api/build/parse`, `GET /api/tree/:version`, `IconResolver` с кэшем, тесты на фикстуре. ✔ sample-код даёт DTO, совпадающий с моком по составу; иконки резолвятся и кэшируются.
- **M5 — Связка с EBS + Config/Live Config** (следующий этап): `PUT /api/channel/:channelId/build` (JWT broadcaster), `GET /api/channel/:channelId/build` (JWT viewer), вставка raw-кода стримером, необязательные поля «имя персонажа» и «ссылка на poe.ninja», хранение в MongoDB (Mongoose, коллекция `builds` по `channelId`), состояния «билд не настроен / ошибка кода», обновление по кнопке Refresh. ✔ полный цикл на тестовом канале.
- **M6 — Деплой + manifest + Hosted Test**: хостинг статики и EBS, manifest.json, allowlist `connect-src` (домен EBS) и `img-src` (`cdn.poe2db.tw`), hosted test. ✔ работает на реальном канале.
- **M7 — Ревью Twitch**: версия для ревью, walkthrough, live EBS. ✔ статус «Released».

## 10. Риски и открытые вопросы
- **poe2db.tw — неофициальный фан-ресурс**: вёрстка/доступность могут измениться, вопросы к ToS и ревью Twitch. Митигация: изолированный `IconResolver`, дисковый кэш, fallback-плейсхолдеры, возможность заменить провайдер (trade2 / ручной маппинг) или проксировать через EBS.
- **Версии дерева**: PoB обновляет `TreeData` каждый сезон; поддерживаем `1_0`, для прочих версий — понятная ошибка; скрипт параметризован версией.
- **Размер дерева**: 1,77 МБ JSON (~334 КБ gzip) — грузим лениво и кэшируем (ETag); Canvas держит 5,5k нод / 6,5k рёбер без проблем.
- **Статы — снимок PoB**: берём сохранённые `<PlayerStat>` (без пересчёта в PoB); если стример изменил конфиг в PoB — нужно заново скопировать код.
- **Нет имени персонажа** в PoB-коде — стример может вручную указать имя при импорте (необязательно); если не задано, шапка показывает класс/ассенданси/уровень/основной скилл. Ссылка на poe.ninja тоже необязательна и используется только как ссылка в шапке (данные с poe.ninja не парсим; URL валидируется на домен `poe.ninja`).
- **PoB-код > 5 КБ** — не помещается в Twitch configuration segment, поэтому хранение в EBS обязательно.
- **Наборы предметов/скиллов**: используем активные (`activeItemSet`, `activeSkillSet`). Из активного `ItemSet` берём слоты UI: `Weapon 1`, `Weapon 1 Swap`, `Weapon 2`, `Weapon 2 Swap`, `Helmet`, `Body Armour`, `Gloves`, `Boots`, `Amulet`, `Ring 1–3`, `Belt`, `Charm 1–6`, `Flask 1/2`; `Ring 3` и `Charm 4–6` показываются только при наличии предмета (как и `Weapon 2`/`Flask 2`). Активный weapon set (`ItemSet weaponSet`, иначе `<Items weaponSet>`, иначе 1) отдаётся в `BuildDto.weaponSet`; переключатель I/II в UI меняет `Weapon 1 ↔ Weapon 1 Swap` и `Weapon 2 ↔ Weapon 2 Swap` (наборы `Set 3` и `Arm/Leg`/`Prospero's Coin` не показываем).
- **MAGIC-предметы**: в PoB-тексте у них нет отдельной строки базового типа — базовый тип определяется по списку `data/item-bases.json` (из `src/Data/Bases/*.lua` PoB2, скрипт `npm run build:bases`): точное совпадение, иначе самое длинное вхождение базы в имя (как в PoB `Item.lua`).

## 11. Изменения в репозитории
- Обновить `PLAN.md` (этот план) и `README.md` (PoB-подход, скрипт `build:tree`, dev-режим, переменные окружения, `MONGODB_URI` для M5).
- Новые файлы: `packages/shared/src/{build,tree,api}.ts`, `scripts/build-tree-data.mjs`, `scripts/build-item-bases.mjs`, `data/tree/1_0.json`, `data/item-bases.json`, `apps/ebs/src/pob/*`, `apps/ebs/src/icons/*`, `apps/ebs/src/app.ts` (роуты), `apps/ebs/src/db/*` (Mongoose-модель билда, M5), `apps/ebs/test/*`, `apps/extension/src/app/{core,features,mock}/*`.
- Зависимости: `fast-xml-parser`, `compression`, `mongoose` (EBS), `@poe2-twitch/shared` (EBS и extension).
