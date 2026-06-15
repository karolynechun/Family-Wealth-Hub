# HR & HW Family Finance Manager

A production-ready Family Finance Operating System for long-term (5–10 year) household financial management. Non-technical family members can manage all aspects of family finances — accounts, transactions, investments, insurance, cards, goals — from one dashboard.

## Run & Operate

- `pnpm --filter @workspace/family-finance run dev` — run the frontend (reads PORT + BASE_PATH from workflow env)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, path /api)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite 6 + Tailwind CSS 4 + shadcn/ui
- Routing: wouter
- Backend: Firebase Auth + Firebase Realtime Database (all data)
- Charts: Recharts
- File parsing: PapaParse (CSV) + xlsx (Excel) — client-side
- Drag-and-drop: @dnd-kit/sortable (dashboard + menu builder)
- Build: Vite (static output)

## Where things live

- `artifacts/family-finance/src/` — all frontend source
- `artifacts/family-finance/src/lib/firebase/config.ts` — Firebase initialization
- `artifacts/family-finance/src/context/` — AuthContext, HouseholdContext, AppConfigContext
- `artifacts/family-finance/src/hooks/` — data hooks (useAccounts, useTransactions, etc.)
- `artifacts/family-finance/src/pages/` — all page components
- `artifacts/family-finance/src/components/` — shared UI components
- `artifacts/family-finance/src/lib/permissions.ts` — role-based permission helpers
- `artifacts/family-finance/src/types/index.ts` — all TypeScript interfaces
- `artifacts/api-server/src/` — Express API server (health check only; data via Firebase)
- `.env.example` — Firebase environment variable template

## Architecture decisions

- **Firebase-only data layer** — All application data stored in Firebase Realtime Database under `/households/{householdId}/`. No PostgreSQL. No Express routes for data. The Express API server exists for the monorepo but is not used for data by this app.
- **Configuration-driven UI** — Every menu item, widget, module, and mode is stored in `config/` in Firebase. Owner can customize everything without code changes.
- **Unified transaction model** — Single `transactions` collection handles income, expense, transfer, investment, dividend types via a `type` field.
- **Module system** — Each feature module (investments, insurance, cards, etc.) has an `enabled` flag in `config/modules/`. Disabled modules hide from sidebar, dashboard, and open no Firebase listeners.
- **Monthly snapshot engine** — `monthlySnapshots/{year-month}` stores historical net worth data. Dashboard charts read from snapshots, not live transactions.
- **Operating modes** — Simple / Standard / Advanced controls which modules are visible. Beginner Mode simplifies the UI without disabling functionality.
- **Role-based permissions** — Four roles: owner, admin, member, viewer. Checked via `src/lib/permissions.ts` `hasPermission()` function. Owner can only be removed by deleting the household.

## Firebase Realtime DB structure

```
/households/{householdId}/
  profile/          ← household name, currency, owner
  config/           ← all UI customization (modules, mode, layout, theme, menu)
  members/          ← family members with roles
  accounts/         ← bank and investment accounts
  transactions/     ← unified income + expense + transfer + investment + dividend
  categories/       ← transaction categories
  budgets/          ← spending budgets by category
  investments/      ← light investment tracking (value, allocation)
  goals/            ← financial goals
  insurance/        ← insurance policies (light)
  cards/            ← credit card spending tracker (light)
  checklist/        ← weekly/monthly/annual tasks
  announcements/    ← family bulletin board
  monthlySnapshots/ ← historical net worth (keyed by "YYYY-MM")
  invitations/      ← pending invite tokens
```

## Environment Variables Required

All must be set in Vercel/Replit with the `VITE_` prefix:

```
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_DATABASE_URL
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
```

## User Roles

| Role | Can Write Data | Can Manage Settings | Can Manage Modules | Can Remove Members |
|---|---|---|---|---|
| Owner | ✅ | ✅ | ✅ | ✅ |
| Admin | ✅ | ✅ | ❌ | ❌ |
| Member | ✅ | ❌ | ❌ | ❌ |
| Viewer | ❌ | ❌ | ❌ | ❌ |

## MVP V1 Modules

- Core: Authentication, Dashboard, Transactions, Accounts, Goals, Checklist, Announcements, Members, Settings
- Light: Investments (value tracking), Cards (spend tracking), Insurance (policy list)
- Deferred: Properties, Documents, Reports, FIRE Simulator

## User preferences

- Application must be operable for 5-10 years without code changes
- Non-technical owner — all customization through web UI
- Korean household context — support KRW and USD currencies
- No emojis in the UI

## Gotchas

- Do NOT use `process.env` on the frontend — use `import.meta.env.VITE_*` instead
- Do NOT restart the family-finance workflow while the design subagent is building
- Firebase Realtime DB requires the `databaseURL` config field — this is separate from the standard Firebase project URL
- The `wouter` router base must be set to `import.meta.env.BASE_URL.replace(/\/$/, "")` for the Replit proxy to work correctly
- All Firebase listeners must be cleaned up in useEffect return functions to prevent memory leaks

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Firebase environment variables are required before the app can render — set them up before first run
