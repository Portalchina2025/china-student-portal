# Supabase Documentation

This project uses a **self-hosted Supabase** instance running in Docker (managed separately from this project).

## Overview

- **Supabase Location**: `/root/workdir/n8n-installer/supabase/docker/`
- **Docker Compose Project**: `localai`
- **Management**: Via docker-compose with `-p localai` flag
- **Supabase CLI**: Used only for database operations with `--db-url` parameter

## Architecture

### Containers

All Supabase containers run in the `localai` Docker Compose project:

- `supabase-kong` (port 8000) - API Gateway
- `supabase-db` - PostgreSQL database (internal only)
- `supabase-pooler` (ports 5432, 6543) - Connection pooler
- `supabase-auth` - Authentication service
- `supabase-rest` - REST API (PostgREST)
- `supabase-storage` - File storage
- `supabase-edge-functions` - Deno Edge Functions runtime
- `supabase-studio` - Admin UI
- `supabase-analytics` - Analytics/Logging
- `supabase-meta` - Database metadata
- `supabase-realtime` - Real-time subscriptions

### Volumes

Edge Functions are stored in a mounted volume:
- **Host**: `/root/workdir/n8n-installer/supabase/docker/volumes/functions/`
- **Container**: `/home/deno/functions`

This means functions **persist** across container restarts.

## Database Operations

### Environment Variables

The project `.env` file contains:

```bash
# Frontend API connection
VITE_SUPABASE_URL=http://localhost:8000
VITE_SUPABASE_ANON_KEY=<anon-key>

# Database connection for migrations
SUPABASE_DB_URL=postgresql://postgres.<tenant-id>:<password>@localhost:6543/postgres
PGSSLMODE=disable
```

### Database Migrations

**⚠️ CRITICAL: Always use this exact pattern:**

```bash
# Apply migrations
source .env && supabase db push --db-url "$SUPABASE_DB_URL"

# Check current schema
source .env && supabase db dump --db-url "$SUPABASE_DB_URL" --schema public

# Create new migration
supabase migration new <migration-name>
```

**Why this pattern?**
1. `source .env` loads the database connection string
2. `--db-url "$SUPABASE_DB_URL"` tells CLI to use external Docker instance (not `supabase start`)
3. Without these, CLI will try to connect to cloud Supabase or fail

### Migration Files

Migrations are stored in `supabase/migrations/` as timestamped SQL files:
```
supabase/migrations/
├── 20250930095538_initial_schema.sql
├── 20250930104007_add_universities.sql
└── 20250930125154_update_profiles.sql
```

## Edge Functions

### Function Location

Functions are stored in:
- **Project**: `supabase/functions/` (for development/version control)
- **Runtime**: `/root/workdir/n8n-installer/supabase/docker/volumes/functions/` (actual execution)

### Available Functions

1. **create-admin** - Create new admin user with email notification
2. **create-student** - Create new student user with credentials email
3. **create-first-admin** - Bootstrap first admin account

### Deploying Functions

Since this is self-hosted Docker Supabase, **NOT** cloud, you cannot use `supabase functions deploy`.

**Option 1: Copy manually** (recommended for single updates)
```bash
# Copy specific function
cp -r supabase/functions/create-admin /root/workdir/n8n-installer/supabase/docker/volumes/functions/

# Restart container to reload
cd /root/workdir/n8n-installer/supabase/docker
docker compose -p localai restart functions
```

**Option 2: Sync all functions**
```bash
# Sync all functions at once
rsync -av --delete supabase/functions/ /root/workdir/n8n-installer/supabase/docker/volumes/functions/

# Restart container
cd /root/workdir/n8n-installer/supabase/docker
docker compose -p localai restart functions
```

### Function Environment Variables

Functions require these environment variables (managed in docker-compose):

- `SUPABASE_URL` - API endpoint (http://kong:8000)
- `SUPABASE_ANON_KEY` - Public anonymous key
- `SUPABASE_SERVICE_ROLE_KEY` - Admin/service role key
- `SUPABASE_DB_URL` - Direct database connection
- `RESEND_API_KEY` - For sending emails via Resend

**To add new environment variables:**

1. Add to `/root/workdir/n8n-installer/supabase/docker/.env`:
   ```bash
   NEW_VAR="value"
   ```

2. Add to docker-compose.yml under `functions` service:
   ```yaml
   environment:
     NEW_VAR: ${NEW_VAR}
   ```

3. Recreate container:
   ```bash
   cd /root/workdir/n8n-installer/supabase/docker
   docker compose -p localai stop functions
   docker compose -p localai rm -f functions
   docker compose -p localai up -d --no-deps functions
   ```

### Testing Functions

```bash
# Without auth (will return authorization error if protected)
curl http://localhost:8000/functions/v1/create-admin

# With auth token
curl -X POST http://localhost:8000/functions/v1/create-student \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"email": "student@example.com", "full_name": "Test Student"}'
```

### Function Logs

```bash
# View Edge Functions logs
docker logs supabase-edge-functions

# Follow logs in real-time
docker logs -f supabase-edge-functions

# Last 50 lines
docker logs --tail 50 supabase-edge-functions
```

## Keys and Authentication

### Getting Keys

To find your Supabase keys:

```bash
# ANON_KEY
docker exec supabase-kong env | grep SUPABASE_ANON_KEY

# SERVICE_ROLE_KEY
docker exec supabase-kong env | grep SUPABASE_SERVICE_KEY
```

These keys are defined in `/root/workdir/n8n-installer/supabase/docker/.env` and set at container startup.

### Using Keys

- **Frontend** (`VITE_SUPABASE_ANON_KEY`): Public anonymous key for browser
- **Backend/Functions** (`SUPABASE_SERVICE_ROLE_KEY`): Admin key for privileged operations

## Configuration Files

### `supabase/config.toml`

**Purpose**: Supabase CLI configuration (minimal for our use case)

```toml
project_id = "local"

[functions.create-admin]
verify_jwt = true

[functions.create-student]
verify_jwt = true

[functions.create-first-admin]
verify_jwt = true
```

**Note**: The `[api]` and `[db]` sections are NOT used because we're not running `supabase start`. They're only needed for CLI-managed local development.

### `.env` (Project Root)

Frontend and database connection configuration:

```bash
VITE_SUPABASE_URL=http://localhost:8000
VITE_SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_DB_URL=postgresql://postgres.<tenant>:<password>@localhost:6543/postgres
PGSSLMODE=disable
```

## Common Operations

### Checking Supabase Status

```bash
# Check all Supabase containers
docker ps --filter "label=com.docker.compose.project=localai" --filter "name=supabase"

# Check specific service health
docker inspect supabase-kong --format '{{.State.Health.Status}}'
```

### Accessing Supabase Studio

Supabase Studio (admin UI) is available at:
```
http://localhost:PORT
```
(Check the actual port in docker-compose.yml or `docker ps`)

### Restarting Services

```bash
cd /root/workdir/n8n-installer/supabase/docker

# Restart single service
docker compose -p localai restart functions

# Restart all Supabase services
docker compose -p localai restart
```

## Troubleshooting

### "Tenant or user not found" Error

This occurs when trying to connect directly to port 5432/6543 without proper tenant format.

**Solution**: Use the connection string from `.env` with `postgres.<tenant-id>` format.

### Migrations Not Applying

**Checklist**:
1. Did you run `source .env` first?
2. Is `--db-url "$SUPABASE_DB_URL"` included?
3. Is the database URL correct in `.env`?
4. Are the containers running? (`docker ps`)

### Functions Not Loading

**Checklist**:
1. Are functions copied to `/root/workdir/n8n-installer/supabase/docker/volumes/functions/`?
2. Did you restart the container?
3. Check logs: `docker logs supabase-edge-functions`
4. Verify environment variables: `docker exec supabase-edge-functions env`

### "Missing API key" for Resend

The function can't find `RESEND_API_KEY`.

**Solution**:
1. Verify it's in `/root/workdir/n8n-installer/supabase/docker/.env`
2. Verify it's in docker-compose.yml under functions environment
3. Recreate container (see "Function Environment Variables" section)

## Best Practices

1. **Always use environment variables** - Never hardcode URLs or keys
2. **Test migrations on backup first** - Database changes can be destructive
3. **Version control functions** - Keep `supabase/functions/` in git
4. **Monitor logs** - Edge Functions logs are crucial for debugging
5. **Document schema changes** - Add comments to migration files
6. **Use transactions** - Wrap related schema changes in BEGIN/COMMIT blocks
