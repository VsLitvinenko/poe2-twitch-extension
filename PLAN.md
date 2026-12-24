# План разработки Twitch-расширения «Просмотр билда PoE2» (Overlay)

## 1. Цель
Twitch-расширение типа **Overlay (Video — Fullscreen)** для Path of Exile 2. Стример один раз подключает свой Path of Exile аккаунт (OAuth), после чего зритель может прямо на стриме открыть оверлей и посмотреть **экипировку, камни умений, пассивки и характеристики** выбранного персонажа.

## 2. Вывод о реализуемости
**Реализуемо**, но с одной важной поправкой:
- У **poe.ninja нет публичного API для персонажей/сборок** (есть только экономика и data-дампы). Сборки poe.ninja сам берёт из официального API GGG.
- Единственный легальный путь — **официальный API GGG** (`api.pathofexile.com`, OAuth 2.1 + PKCE). Данные персонажа доступны только после авторизации владельца аккаунта (стримера).
- **Изображения — те же, что у poe.ninja**: оба используют CDN GGG (`web.poecdn.com`); URL картинки приходит в поле `icon` каждого предмета. «Те же изображения» — работает из коробки.

## 3. Архитектура
```
┌──────────────────────────── Twitch ────────────────────────────┐
│  Зритель/стример (браузер)                                     │
│    └─ Overlay iframe → Angular frontend                       │
│          │  JWT (Twitch.ext.onAuthorized)                     │
│          ▼                                                    │
│  EBS (Node.js + TypeScript)  ←— наш бэкенд                    │
│    ├─ проверка JWT (Twitch shared secret)                     │
│    ├─ OAuth GGG: хранение/обновление refresh_token            │
│    ├─ запросы к GGG API + кэш                                 │
│    └─ REST API для фронта                                     │
└────────────────────────────────────────────────────────────────┘
          │ OAuth / данные         │ иконки (item.icon)
          ▼                        ▼
  api.pathofexile.com        web.poecdn.com (CDN GGG)
```

## 4. Поток данных (end-to-end)
1. Стример открывает **Config** страницу расширения → кнопка «Подключить Path of Exile».
2. OAuth GGG (Authorization Code + PKCE) → callback на EBS → сохраняем `refresh_token` (шифрованно, по `channelId`).
3. Стример выбирает персонажа из списка `GET /character/poe2`.
4. EBS по запросу/периодически тянет `GET /character/poe2/<name>`, кэширует (TTL ~5–10 мин) и отдаёт фронту.
5. Зритель открывает оверлей → Angular получает JWT (`Twitch.ext.onAuthorized`) → запрос к EBS с JWT → рендер экипировки/камней/пассивок.

## 5. Технологии и структура проекта
Monorepo (npm workspaces):
```
poe-ninja-twitch/
  apps/extension/     # Angular (frontend оверлея)
  apps/ebs/           # Node.js + TypeScript + Express (бэкенд)
  packages/shared/    # общие типы (DTO персонажа, предмета)
```
- **Frontend**: Angular 22.3.4, standalone components, Signals, OnPush.
- **EBS**: Express + TypeScript, `jsonwebtoken` (JWT), `axios`/`fetch`; хранилище — **MongoDB + Mongoose** (опционально Redis для кэша).
- **Хостинг**: статика (сборка Angular) на CDN/статик-хостинге; EBS на Node-хостинге (Fly.io/Railway/Cloud Run).

## 6. Интеграция с GGG API (детали)
- Регистрация приложения: `pathofexile.com/developer` → `client_id`, `client_secret`, `redirect_uri` (на EBS).
- **OAuth 2.1 + PKCE**: `code_verifier`/`code_challenge` (S256), `www.pathofexile.com/oauth/authorize` → `POST www.pathofexile.com/oauth/token`. Access-токен живёт 30 дней + `refresh_token`.
- **Scopes**: `account:characters` (персонажи и инвентарь) + `account:profile` (для имени аккаунта / привязки Twitch).
- **Базовый хост API**: `https://api.pathofexile.com`.
- **Эндпоинты**:
  - `GET /character/poe2` — список персонажей (name, class, level).
  - `GET /character/poe2/<name>` — полные данные: `equipment[]`, `skills[]` (камни, PoE2), `jewels[]`, `passives` (hashes, specialisations set1/2/3), `metadata`.
- **Item (предмет)**: `icon` (URL картинки), `name`, `typeLine`, `rarity`, `identified`, `ilvl`, `properties[]`, `requirements[]`, `explicitMods[]`/`implicitMods[]` (текст модов уже готовый), `socketedItems[]`, `gemSockets` (PoE2).
- **Камни**: `skills[]` — это объекты Item с полями гемов (`gemSkill`, `gemSockets`, `properties` с уровнями).
- **Изображения**: `item.icon` → hotlink в `<img>` на CDN GGG (CORS для `<img>` не нужен).
- ⚠️ GGG помечает: «limited APIs that return PoE2 game information» — поддержка PoE2 ещё дозревает (см. риски).

## 7. Интеграция с Twitch (детали)
- **Тип**: Video — Fullscreen (Overlay). Прозрачный фон, интерактивные элементы поверх видео.
- **Helper**: `window.Twitch.ext.onAuthorized(auth => …)` → `auth.token` (JWT), `auth.channelId`, `auth.userId`. JWT передаём в EBS заголовком для проверки.
- **EBS**: проверка JWT (`verify(jwt, sharedSecret)`), при необходимости — подпись собственных JWT (`role: external`, `user_id`) для вызовов Twitch API.
- **Страницы** (Asset Hosting):
  - `Viewer Path` — оверлей.
  - `Config Path` — подключение PoE + выбор персонажа (install-time).
  - `Live Config Path` — кнопка refresh/смена персонажа во время стрима.
- **Allowlist**: данные идут через EBS, поэтому внешние fetch-домены фронту почти не нужны (иконки — `<img>`, можно добавить `web.poecdn.com` в allowlist при необходимости).
- **Ревью**: категория Game = Path of Exile 2, review-канал + walkthrough, живой EBS на время проверки.

## 8. UI/UX оверлея
- Прозрачный оверлей, по умолчанию скрыт; компактная кнопка-триггер открывает панель персонажа (например, слева/справа).
- Панель: шапка (имя, класс, уровень) → вкладки «Экипировка» / «Камни» / «Пассивки и статы».
- Экипировка: сетка слотов с иконками (`icon`), hover/клик → детали (моды, статы, требования, сокеты).
- Камни: список активных/поддерживающих камней с уровнями и качеством.
- Пассивки/статы: сводка характеристик + (позже) отрисовка выделенных нод на дереве.
- Учитывать pointer-events оверлея: интерактивны только элементы панели, остальное прозрачно и «кликабельно насквозь».

## 9. Этапы разработки (с критериями приёмки)
- **M0 — Скелет**: monorepo, Angular-проект, EBS-проект, общие типы. ✔ оба приложения стартуют локально.
- **M1 — OAuth + список персонажей**: PKCE-флоу, сохранение refresh_token, `GET /character/poe2`. ✔ стример подключает PoE и видит список персонажей в конфиге.
- **M2 — Данные персонажа**: `GET /character/poe2/<name>` + кэш + REST API для фронта. ✔ EBS отдаёт экипировку/камни/пассивки в JSON.
- **M3 — Frontend: helper + экипировка**: интеграция `Twitch.ext`, auth к EBS, рендер сетки экипировки с иконками и деталями. ✔ зритель видит вещи персонажа.
- **M4 — Камни + пассивки + панель**: вкладки камней и статов, collapsible overlay UI, прозрачность. ✔ весь билд доступен зрителю.
- **M5 — Config/Live Config**: страницы подключения PoE, выбора персонажа, refresh. ✔ полный цикл настройки стримером.
- **M6 — Деплой + manifest + Hosted Test**: хостинг статики и EBS, manifest.json, hosted test на канале. ✔ работает на реальном канале.
- **M7 — Ревью Twitch**: версия для ревью, walkthrough, live EBS. ✔ статус «Released».

## 10. Риски и открытые вопросы
- **PoE2 API «limited»**: некоторые поля/эндпоинты PoE2 могут отсутствовать или меняться — заложить быстрый мониторинг и обработку ошибок.
- **Полное пассивное дерево**: для отрисовки дерева нужен tree-JSON GGG + координаты нод — самая трудоёмкая UI-часть. На MVP — сводка статов/выделенные ноды, полное дерево — отдельный этап.
- **OAuth внутри iframe конфига**: редирект на GGG и обратно в iframe — делать через popup/redirect с возвратом и `postMessage`, чтобы корректно завершить флоу.
- **Overlay pointer-events / прозрачность**: особенности Twitch — проверять на hosted test.
- **Rate limits / протухание токена**: корректно обновлять access_token по `refresh_token`, кэшировать данные.
- **Точные названия scopes**: подтверждены из доков (`account:characters`, `account:profile`) — сверить при регистрации приложения.

## 11. Допущения (подтвердить при старте)
- У стримера есть аккаунт на `pathofexile.com` и доступ к регистрации приложения в developer-кабинете.
- EBS размещаем на собственном хостинге (Twitch не хостит произвольный EBS-код).
- Персонаж стримера публичный (для корректной выдачи через API).
