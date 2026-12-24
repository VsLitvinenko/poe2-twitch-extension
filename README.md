# PoE2 Twitch Extension

Twitch Extension (**Overlay / Video — Fullscreen**) для просмотра билда персонажа Path of Exile 2 прямо на стриме.

Полный план разработки — в [PLAN.md](./PLAN.md).

## Структура (npm workspaces)

```
apps/
  extension/        # Angular 22 (overlay, config, live config)
  ebs/              # Extension Backend Service: Node.js + TypeScript + Express
packages/
  shared/           # общие типы и DTO (персонаж, предмет, камень)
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

## Сборка

```bash
npm run build            # shared -> ebs -> extension
npm run build:shared
npm run build:ebs
npm run build:extension
```

## EBS

- `GET /health` — проверка живости сервиса.
- Переменные окружения: см. `apps/ebs/.env.example` (`PORT`, `NODE_ENV`).

## Текущий статус

**M0 — Скелет**: monorepo, Angular-приложение, EBS-приложение, пакет общих типов. Оба приложения запускаются локально.
