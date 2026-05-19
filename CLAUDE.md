# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
Всегда пиши мне в чате по русски

# При работе над проектом каждый раз изучай
- **Используй специализированных агентов:**
  - `senior-frontend-dev` - для всех задач связанных с фронтендом
  - `project-manager` - для управления проектом, планирования, обновления документации
- **Все правила в `.project/rules/`** - изучай перед началом работы
- **В соответствии с правилами обновляй состояние проекта в `.project/management/`**
- **А также документацию в `docs/`**

## Project Management

### Management Documentation Structure

All project management documentation is stored in `.project/management/`:

- **[01-PROJECT-STATE.md](.project/management/01-PROJECT-STATE.md)** - Current project state, implemented features, metrics
- **[02-BACKLOG.md](.project/management/02-BACKLOG.md)** - Full task backlog with priorities, estimates, and dependencies
- **[03-FUTURE-SPRINTS.md](.project/management/03-FUTURE-SPRINTS.md)** - Sprint planning for future iterations
- **[04-CURRENT_SPRINT.md](.project/management/04-CURRENT_SPRINT.md)** - Current sprint tasks and progress
- **[05-DECISIONS.md](.project/management/05-DECISIONS.md)** - Architectural and technical decisions log
- **[05-PROBLEMS.md](.project/management/05-PROBLEMS.md)** - Known issues and blockers

### Management Rules

All management rules are in `.project/rules/management/`:

- **state-keeper-always.mdc** - Rules for maintaining project state documentation
- **task-manager-always.mdc** - Task management protocols and workflow
- **workflow-enforcer-always.mdc** - Git workflow, commit conventions, deployment rules

**IMPORTANT:** Always read and follow these rules when working on the project.

## Project Overview
China Student Portal - a student portal application for managing Chinese university applications, visas, dormitory, transfers, and administrative tasks. Built with React, TypeScript, Vite, shadcn/ui, and Supabase (self-hosted).

## Documentation

### Technical Documentation
- **[Supabase Documentation](docs/supabase.md)** - Detailed guide for database migrations, Edge Functions deployment, keys management, and troubleshooting
- **[Infrastructure Documentation](docs/infra.md)** - Docker container management, environment variables, volumes, networking, and maintenance procedures
- **[Quick Reference Cheatsheet](docs/CHEATSHEET.md)** - Common commands and operations at a glance

### Project Requirements
- **[Business Requirements](docs/project-requirements/business-task.md)** - Complete business requirements and functional specifications

## Development Commands

### Frontend Development
```bash
npm run dev              # Start dev server on port 8080
npm run build            # Production build
npm run build:dev        # Development build
npm run lint             # Run ESLint
npm run preview          # Preview production build
```

### Supabase (Self-Hosted in Docker)

The project uses a **self-hosted Supabase** instance running in Docker within the project deployment folder.

**⚠️ CRITICAL RULE: ALL Supabase CLI database commands MUST:**
1. Start with `source .env &&` to load environment variables
2. Include `--db-url "$SUPABASE_DB_URL"` to connect to the Docker instance

**Database Migrations:**
```bash
# Apply migrations (ALWAYS use this format)
source .env && supabase db push --db-url "$SUPABASE_DB_URL"

# Check database connection
source .env && supabase db dump --db-url "$SUPABASE_DB_URL" --schema public

# Any other db commands - same pattern
source .env && supabase db <command> --db-url "$SUPABASE_DB_URL"
```

**Edge Functions Deployment:**

⚠️ **Self-hosted Supabase CANNOT use `supabase functions deploy`**

Edge Functions are stored in volumes and automatically mounted to the container:
```bash
# Functions source code location (committed to git):
deployment/supabase/volumes/functions/
  ├── create-admin/
  ├── create-first-admin/
  ├── create-student/
  ├── reset-password/
  └── send-notification/

# To apply changes after editing functions:
cd deployment/supabase
docker compose restart functions
```

See [Supabase Documentation](docs/supabase.md#deploying-functions) for details.

**Important:**
- **Supabase Location**: `deployment/supabase/` (new dedicated deployment)
- **Docker Project**: `supabase` (not managed by external docker-compose)
- **NEVER run `supabase db` commands without `source .env &&` and `--db-url "$SUPABASE_DB_URL"`**
- The `.env` file contains `SUPABASE_DB_URL` with the correct connection string
- All Supabase containers: `cd deployment/supabase && docker compose ps`

## Architecture

### Authentication & Authorization

Two distinct user flows with role-based access:

1. **Students** (`/login`) - Access student portal features
2. **Admins** (`/admin/login`) - Access admin panel with full management capabilities

**AuthGuard Component** ([src/components/AuthGuard.tsx](src/components/AuthGuard.tsx)) handles:
- Route protection based on authentication state
- Role-based access control (student vs admin)
- Automatic redirects to appropriate login pages
- Cross-role navigation prevention (students → admin panel, admins → student portal)

### Frontend Structure

**Route Organization:**
- Student routes: Root level (`/`, `/visa`, `/applications`, etc.)
- Admin routes: Under `/admin` prefix with student management at `/admin/students/:studentId/*`

**Key Patterns:**
- `useAuth()` hook for authentication state
- TanStack Query for data fetching and caching
- shadcn/ui components (customizable, not a monolithic library)
- Path alias `@/` maps to `src/`

### Backend (Supabase)

**Database:**
- PostgreSQL with migrations in `supabase/migrations/`
- Migrations are timestamped SQL files
- Schema includes: profiles (with role), universities, applications, visas, documents, etc.

**Edge Functions** (`deployment/supabase/functions/`):
- Deno-based serverless functions
- `create-student`, `create-admin`, `create-first-admin` - user creation with email notifications via Resend
- All functions require JWT verification (`verify_jwt = true` in config.toml)
- Use service role key for admin operations

**Required Environment Variables for Edge Functions:**
- `RESEND_API_KEY` - for sending emails
- `SUPABASE_URL` - Supabase API URL
- `SUPABASE_ANON_KEY` - Anonymous key
- `SUPABASE_SERVICE_ROLE_KEY` - Admin key for privileged operations
- `SUPABASE_DB_URL` - Database connection string

**Required Environment Variables for Caddy (SSL/DNS):**
- `TIMEWEB_API_TOKEN` - Timeweb Cloud API token for DNS-challenge (wildcard certificates)
- `LETSENCRYPT_EMAIL` - Email for Let's Encrypt notifications
- `APP_HOSTNAME`, `SUPABASE_HOSTNAME`, `GRAFANA_HOSTNAME`, `POSTGRESUS_HOSTNAME` - domain names

### Supabase Client Configuration

File: [src/integrations/supabase/client.ts](src/integrations/supabase/client.ts)

Uses environment variables from `.env`:
- `VITE_SUPABASE_URL` - API endpoint (http://localhost:8000 for local Docker)
- `VITE_SUPABASE_ANON_KEY` - Public anonymous key

Client configured with:
- localStorage for auth persistence
- Auto token refresh
- TypeScript types from `src/integrations/supabase/types.ts`

### Docker Supabase Setup

**Infrastructure Location**: `deployment/supabase/` (within project)
**Docker Project**: `supabase`
**Management**: Standard docker-compose commands

Containers (running in `supabase_default` network):
- `supabase-kong` - API gateway on port 8000
- `supabase-db` - PostgreSQL on port 5432
- `supabase-functions` - Deno Edge Functions runtime
- `supabase-storage` - S3-backed storage (Timeweb.cloud)
- `supabase-studio` - Admin UI on port 3000
- `supabase-auth`, `supabase-rest`, `supabase-realtime`, etc.

**Edge Functions Volume**: `deployment/supabase/volumes/functions/` (persists across restarts)

**Storage**: External S3 (Timeweb.cloud bucket: `68aeef5d-china-students-portal-dev`)

See [Infrastructure Documentation](docs/infra.md) for complete container management guide.

## TypeScript Configuration

- `noImplicitAny: false`, `strictNullChecks: false` - relaxed for rapid development
- Path alias: `@/*` → `./src/*`
- Uses SWC for fast compilation

## Common Gotchas

1. **Supabase CLI and Docker:** The CLI doesn't automatically detect existing Docker containers. Always use `--db-url` parameter.
2. **Client-side env vars:** Vite requires `VITE_` prefix for variables exposed to browser
3. **Admin route access:** Admins cannot access student routes and vice versa (enforced by AuthGuard)
4. **Edge Functions deployment:** Functions need secrets configured in Supabase dashboard or via CLI
- пользуйся psql а не supabase cli