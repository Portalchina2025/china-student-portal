# Supabase Documentation

This project uses a **self-hosted Supabase** instance running in Docker within the project deployment folder.

## Overview

- **Supabase Location**: `/root/workdir/china-student-portal/deployment/supabase/`
- **Docker Compose Project**: `supabase` (new dedicated project)
- **Management**: Via docker-compose commands in deployment folder
- **Supabase CLI**: Used for database operations with `--db-url` parameter

## Architecture

### Containers

All Supabase containers run in the `supabase` Docker Compose project:

- `supabase-kong` (port 8000) - API Gateway
- `supabase-db` (port 5432) - PostgreSQL database
- `supabase-auth` - Authentication service
- `supabase-rest` - REST API (PostgREST)
- `supabase-storage` - File storage (S3 backend: Timeweb.cloud)
- `supabase-functions` - Deno Edge Functions runtime
- `supabase-studio` (port 3000) - Admin UI
- `supabase-analytics` - Analytics/Logging
- `supabase-meta` - Database metadata
- `supabase-realtime` - Real-time subscriptions
- `supabase-imgproxy` - Image transformation
- `supabase-vector` - Log aggregation

### Network

All containers communicate via `supabase_default` Docker network.

### Volumes

Data and configurations are stored in:
- **Database**: `deployment/supabase/volumes/db/data/` - PostgreSQL data
- **Edge Functions**: `deployment/supabase/volumes/functions/` - Deno functions
- **Logs**: `deployment/supabase/volumes/logs/` - Vector logs
- **Storage**: **S3 Timeweb.cloud** (no local volume, files in cloud)

## Database Operations

### Environment Variables

The project `.env` file contains:

```bash
# Frontend API connection
VITE_SUPABASE_URL=http://localhost:8000
VITE_SUPABASE_ANON_KEY=<anon-key-from-generation>

# Database connection for migrations (через Supavisor pooler)
SUPABASE_DB_URL=postgresql://postgres.supabase:<db-password>@localhost:5432/postgres
PGSSLMODE=disable

# Supabase service credentials (generated при setup)
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
ANON_KEY=<anon-key>
SERVICE_ROLE_KEY=<service-role-key>
JWT_SECRET=<jwt-secret>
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
├── 20250930125154_update_profiles.sql
├── 20251010101200_add_useful_files_metadata.sql
├── 20251010101300_add_file_timestamps_triggers.sql
├── 20251010101400_update_file_rls_policies.sql
└── 20251010101500_create_storage_buckets.sql
```

**Current schema:** 7 migrations applied (до 20251010101500)

## Edge Functions

### Function Location

Functions are stored in `deployment/supabase/volumes/functions/` and are:
- **Version controlled** - committed to git as source code
- **Automatically mounted** - Docker mounts this directory to `/home/deno/functions` inside the container
- **No copying needed** - Deno compiles and runs them directly

### Available Functions

1. **create-admin** - Create new admin user with email notification
2. **create-student** - Create new student user with credentials email
3. **create-first-admin** - Bootstrap first admin account
4. **reset-password** - Reset password for users
5. **send-notification** - Send notifications to users

### Deploying Functions

Since this is self-hosted Docker Supabase, **NOT** cloud, you cannot use `supabase functions deploy`.

**How it works:**
- Functions are in `deployment/supabase/volumes/functions/`
- This directory is mounted to the Edge Functions container via docker-compose
- To apply changes after editing a function, simply restart the container:

```bash
# Navigate to deployment directory
cd deployment/supabase

# Restart Edge Functions container
docker compose restart functions

# Wait a few seconds for functions to reload
sleep 5

# Test the function
curl -X POST http://localhost:8000/functions/v1/your-function \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}'
```

### Function Environment Variables

Functions require these environment variables (configured in `.env` file):

- `SUPABASE_URL` - API endpoint (http://kong:8000 internal)
- `SUPABASE_ANON_KEY` - Public anonymous key
- `SUPABASE_SERVICE_ROLE_KEY` - Admin/service role key
- `SUPABASE_DB_URL` - Direct database connection
- `RESEND_API_KEY` - For sending emails via Resend
- `APP_URL` - Frontend URL for email links
- `EMAIL_FROM` - Sender email address

**To add new environment variables:**

1. Add to project `.env`:
   ```bash
   NEW_VAR="value"
   ```

2. Reference in `deployment/supabase/.env` or docker-compose if needed

3. Restart functions container:
   ```bash
   cd deployment/supabase
   docker compose restart functions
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

## Storage Configuration

### S3 Backend Integration

Supabase Storage is configured to use **external S3** (Timeweb.cloud) instead of local filesystem.

**Configuration location:** `deployment/supabase/.env` (sourced from project `.env`)

```bash
# S3 Provider Settings (in project .env)
S3_PROTOCOL=https
S3_ENDPOINT=s3.twcstorage.ru
S3_REGION=ru-1
S3_BUCKET=68aeef5d-china-students-portal-dev

# S3 Credentials
S3_ACCESS_KEY_ID=<your-timeweb-access-key>
S3_SECRET_ACCESS_KEY=<your-timeweb-secret-key>
```

**Docker Compose Configuration:**

The `storage` service uses these environment variables:

```yaml
storage:
  image: supabase/storage-api
  environment:
    STORAGE_BACKEND: s3              # ← Key setting: s3 mode (not file)
    TENANT_ID: ${TENANT_ID:-stub}    # For self-hosted, always "stub"
    REGION: ${S3_REGION}
    GLOBAL_S3_BUCKET: ${S3_BUCKET}
    GLOBAL_S3_PROTOCOL: ${S3_PROTOCOL}
    GLOBAL_S3_ENDPOINT: ${S3_ENDPOINT}
    AWS_ACCESS_KEY_ID: ${S3_ACCESS_KEY_ID}
    AWS_SECRET_ACCESS_KEY: ${S3_SECRET_ACCESS_KEY}
    # ... other settings
```

### Storage Structure

Files are organized in S3:
```
s3://68aeef5d-china-students-portal-dev/
└── stub/                      # TENANT_ID
    ├── documents/             # Private bucket (student documents)
    │   └── {user_id}/
    │       └── {timestamp}_{filename}
    └── useful-files/          # Public bucket (shared files)
        ├── guides/
        ├── forms/
        ├── presentations/
        └── other/
```

### How to Change S3 Credentials

1. **Update project `.env` file:**
   ```bash
   cd /root/workdir/china-student-portal
   nano .env
   # Edit S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, etc.
   ```

2. **Restart storage container:**
   ```bash
   cd deployment/supabase
   docker compose restart storage
   ```

3. **Verify S3 connection:**
   ```bash
   docker logs supabase-storage | grep -i s3
   # Should show: "Storage backend: s3"
   # Should NOT show: "S3 connection error"
   ```

### Switching to Another S3 Provider

To use AWS S3, DigitalOcean Spaces, MinIO, or another S3-compatible provider:

1. **Update environment variables:**
   ```bash
   # AWS S3 example
   S3_PROTOCOL=https
   S3_ENDPOINT=s3.amazonaws.com
   S3_REGION=us-east-1
   S3_BUCKET=my-bucket
   S3_ACCESS_KEY_ID=AWS_KEY
   S3_SECRET_ACCESS_KEY=AWS_SECRET
   ```

2. **Migrate existing files** (if needed):
   ```bash
   # Using AWS CLI
   aws s3 sync \
     s3://68aeef5d-china-students-portal-dev \
     s3://my-bucket \
     --source-region ru-1 \
     --region us-east-1
   ```

3. **Restart storage:**
   ```bash
   cd deployment/supabase
   docker compose restart storage
   ```

### Checking Storage Status

```bash
# Check storage container logs
docker logs supabase-storage --tail 50

# Verify S3 settings
docker exec supabase-storage env | grep -E 'S3|STORAGE'

# Test file upload (from frontend or curl)
curl -X POST "http://localhost:8000/storage/v1/object/useful-files/test.txt" \
  -H "Authorization: Bearer $ANON_KEY" \
  -F "file=@test.txt"
```

### Storage Policies (RLS)

Storage access is controlled by **Storage Policies** (similar to RLS on tables):

```sql
-- Example: Students can only read their own documents
CREATE POLICY "Students can download own documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
```

To update storage policies:
```bash
source .env && supabase db push --db-url "$SUPABASE_DB_URL"
```

### Troubleshooting Storage

**Problem: Files not uploading to S3**

1. Check S3 credentials in `.env`
2. Check storage logs: `docker logs supabase-storage`
3. Test S3 endpoint connectivity:
   ```bash
   curl -I https://s3.twcstorage.ru
   ```

**Problem: "Storage backend: file" instead of "s3"**

Environment variables not loaded. Solution:
```bash
cd deployment/supabase
docker compose stop storage
docker compose rm -f storage
docker compose up -d storage
docker logs supabase-storage | grep "Storage backend"
```

**Problem: 403 Forbidden errors**

Check:
1. S3 credentials are correct
2. Bucket name matches S3_BUCKET
3. Storage Policies allow the operation

**More details:** See [Storage Architecture Documentation](./storage-architecture.md)

---

## Keys and Authentication

### Getting Keys

Supabase keys are generated during initial setup using `deployment/supabase/generate-new-secrets.sh`.

Keys are stored in:
- **Project `.env`**: VITE_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
- **Deployment `.env`**: `deployment/supabase/.env` (references project .env)

To view current keys:
```bash
# From project .env
grep -E 'ANON_KEY|SERVICE_ROLE_KEY' .env

# From running container
docker exec supabase-kong env | grep -E 'ANON_KEY|SERVICE_KEY'
```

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
cd deployment/supabase
docker compose ps

# Check specific service health
docker inspect supabase-kong --format '{{.State.Health.Status}}'

# View all services logs
docker compose logs -f
```

### Accessing Supabase Studio

Supabase Studio (admin UI) is available at:
```
http://localhost:3000
```

Default credentials (after first setup):
- Email: `tech@portalchina.ru` (or your DASHBOARD_USERNAME from .env)
- Password: Generated during setup (check `.env` for DASHBOARD_PASSWORD)

### Restarting Services

```bash
cd deployment/supabase

# Restart single service
docker compose restart functions

# Restart all Supabase services
docker compose restart

# Stop all services
docker compose stop

# Start all services
docker compose up -d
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
1. Are functions copied to `deployment/supabase/volumes/functions/`?
2. Did you restart the container? `cd deployment/supabase && docker compose restart functions`
3. Check logs: `docker logs supabase-functions`
4. Verify environment variables: `docker exec supabase-functions env`

### "Missing API key" for Resend

The function can't find `RESEND_API_KEY`.

**Solution**:
1. Verify it's in project `.env`: `grep RESEND_API_KEY .env`
2. Restart functions container:
   ```bash
   cd deployment/supabase
   docker compose restart functions
   ```

## Best Practices

1. **Always use environment variables** - Never hardcode URLs or keys
2. **Test migrations on backup first** - Database changes can be destructive
3. **Version control functions** - Keep `deployment/supabase/volumes/functions/` in git
4. **Monitor logs** - Edge Functions logs are crucial for debugging
5. **Document schema changes** - Add comments to migration files
6. **Use transactions** - Wrap related schema changes in BEGIN/COMMIT blocks
