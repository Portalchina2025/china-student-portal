# Infrastructure Documentation

This document describes the Docker infrastructure setup and how to manage containers, environments, and services.

## Overview

The project uses an **external Docker infrastructure** managed by docker-compose in a separate location:

- **Infrastructure Location**: `/root/workdir/n8n-installer/`
- **Docker Compose Project Name**: `localai`
- **Supabase Services**: `/root/workdir/n8n-installer/supabase/docker/`

## Architecture

### Project Structure

```
/root/workdir/n8n-installer/
├── docker-compose.yml           # Main compose (n8n, postgres, etc)
├── supabase/
│   └── docker/
│       ├── docker-compose.yml   # Supabase services
│       ├── .env                 # Supabase configuration
│       └── volumes/
│           ├── functions/       # Edge Functions (mounted volume)
│           ├── db/              # Database data
│           └── storage/         # File storage
└── [other services...]
```

### Docker Compose Project

All containers run under a single docker-compose project named **`localai`**:

```bash
# View all containers in the project
docker ps --filter "label=com.docker.compose.project=localai"
```

This includes:
- **China Campus Guide** - Frontend application (Vite dev server)
- Supabase services (kong, db, auth, functions, etc.)
- PostgreSQL database
- Grafana, Prometheus, Caddy
- Redis, Portainer
- Other infrastructure services

## Container Management

### Working with Docker Compose

**⚠️ CRITICAL: Always use `-p localai` when managing containers**

The project uses a **multi-file compose setup** where services are spread across multiple compose files but managed as a single project.

#### Basic Commands

```bash
# Navigate to service directory
cd /root/workdir/n8n-installer/supabase/docker

# Start/restart a service
docker compose -p localai up -d functions
docker compose -p localai restart functions

# Stop a service
docker compose -p localai stop functions

# Remove a service (keeps volumes)
docker compose -p localai rm -f functions

# Force recreate (useful after config changes)
docker compose -p localai up -d --no-deps --force-recreate functions

# View logs
docker compose -p localai logs -f functions
```

#### Important Flags

- `-p localai` - Specify project name (REQUIRED)
- `-d` - Detached mode (run in background)
- `--no-deps` - Don't restart dependent services
- `--force-recreate` - Recreate container even if config unchanged
- `-f` - Force remove without confirmation

### Why `-p localai`?

Without `-p localai`, docker-compose creates a NEW project based on directory name:
- ❌ `docker compose up` → Creates `supabase` project (wrong!)
- ✅ `docker compose -p localai up` → Uses existing `localai` project (correct!)

### Container Inspection

```bash
# Check container health
docker inspect supabase-kong --format '{{.State.Health.Status}}'

# View all environment variables
docker exec supabase-kong env

# Check specific variable
docker exec supabase-kong env | grep SUPABASE_ANON_KEY

# View container config
docker inspect supabase-kong | jq '.[0].Config'

# Check mounts/volumes
docker inspect supabase-edge-functions --format '{{json .Mounts}}' | jq
```

### Finding Container Information

```bash
# Find which compose file manages a container
docker inspect supabase-kong --format '{{.Config.Labels}}' | grep working_dir

# List all services in project
docker compose -p localai config --services

# Find container by service name
docker ps --filter "label=com.docker.compose.service=functions" --filter "label=com.docker.compose.project=localai"
```

## Environment Variables

### Environment File Structure

Environment variables are managed at **multiple levels**:

1. **Project `.env`** (`/root/workdir/china-campus-guide/.env`)
   - Frontend configuration
   - Database connection for development
   - Used by: Frontend app, Supabase CLI

2. **Docker `.env`** (`/root/workdir/n8n-installer/supabase/docker/.env`)
   - Container environment variables
   - Service keys and passwords
   - Used by: Docker Compose to configure containers

3. **Functions `.env`** (NOT USED - see below)
   - `/root/workdir/n8n-installer/supabase/docker/volumes/functions/.env`
   - ⚠️ This file exists but is NOT read by Edge Functions runtime
   - Environment variables MUST be passed through docker-compose

### Adding Environment Variables

**For Edge Functions:**

1. Add variable to Docker `.env`:
   ```bash
   vim /root/workdir/n8n-installer/supabase/docker/.env
   ```
   ```bash
   NEW_SECRET="my-secret-value"
   ```

2. Update docker-compose.yml:
   ```bash
   vim /root/workdir/n8n-installer/supabase/docker/docker-compose.yml
   ```
   Find the `functions:` service and add under `environment:`:
   ```yaml
   functions:
     environment:
       NEW_SECRET: ${NEW_SECRET}
   ```

3. Recreate container:
   ```bash
   cd /root/workdir/n8n-installer/supabase/docker
   docker compose -p localai stop functions
   docker compose -p localai rm -f functions
   docker compose -p localai up -d --no-deps functions
   ```

4. Verify:
   ```bash
   docker exec supabase-edge-functions env | grep NEW_SECRET
   ```

**For Other Services:**

Same process - edit `.env`, update compose file, recreate container.

### Environment Variable Precedence

1. **docker-compose.yml** `environment:` section (highest priority)
2. **.env** file values via `${VARIABLE}` substitution
3. **Host environment** variables (if not in .env)

### Viewing Current Environment

```bash
# See what docker-compose will use
cd /root/workdir/n8n-installer/supabase/docker
docker compose -p localai config | grep -A 20 "functions:"

# See actual container environment
docker exec supabase-edge-functions env
```

## Volume Management

### Mounted Volumes

Edge Functions use a **bind mount** (not a named volume):

```bash
# Host path (persists across container restarts)
/root/workdir/n8n-installer/supabase/docker/volumes/functions/

# Container path
/home/deno/functions
```

**This means:**
- Files survive container deletion
- Changes on host immediately reflect in container
- No `docker cp` needed for updates (just restart container)

### Working with Volumes

```bash
# List all volumes in project
docker volume ls --filter "label=com.docker.compose.project=localai"

# Inspect volume
docker volume inspect supabase_db-config

# View files in mounted volume (from host)
ls -la /root/workdir/n8n-installer/supabase/docker/volumes/functions/

# View files in mounted volume (from container)
docker exec supabase-edge-functions ls -la /home/deno/functions
```

### Updating Files in Volumes

**For Edge Functions** (bind mount):
```bash
# Option 1: Edit on host directly
vim /root/workdir/n8n-installer/supabase/docker/volumes/functions/create-admin/index.ts

# Option 2: Copy from project
cp -r supabase/functions/create-admin /root/workdir/n8n-installer/supabase/docker/volumes/functions/

# Restart to reload
docker compose -p localai restart functions
```

**For named volumes** (like database):
```bash
# Copy into container
docker cp ./local-file.txt supabase-db:/path/in/container/

# Copy from container
docker cp supabase-db:/path/in/container/file.txt ./local-file.txt
```

## Network Configuration

### Docker Networks

Containers communicate via Docker networks:

```bash
# List networks
docker network ls

# Inspect network
docker network inspect localai_default

# Find which network a container uses
docker inspect supabase-kong --format '{{.HostConfig.NetworkMode}}'
```

### Service Discovery

Containers use **service names** for internal communication:

```yaml
# In docker-compose.yml
services:
  kong:
    # Accessible as: http://kong:8000

  functions:
    environment:
      SUPABASE_URL: http://kong:8000  # Uses service name
```

### Port Mapping

```bash
# View exposed ports
docker ps --format "table {{.Names}}\t{{.Ports}}"

# Common Supabase ports:
# - 8000: Kong API Gateway (HTTP)
# - 8443: Kong API Gateway (HTTPS)
# - 5432: Supabase Pooler (PostgreSQL)
# - 6543: Supabase Pooler (Transaction mode)
# - 4000: Analytics
```

## Logs and Debugging

### Viewing Logs

```bash
# View logs for specific service
docker logs supabase-edge-functions

# Follow logs in real-time
docker logs -f supabase-edge-functions

# Last N lines
docker logs --tail 50 supabase-edge-functions

# With timestamps
docker logs -t supabase-edge-functions

# Since specific time
docker logs --since 2024-01-01T00:00:00 supabase-edge-functions
```

### Debugging Container Issues

```bash
# Check if container is running
docker ps | grep supabase-edge-functions

# Check container status
docker inspect supabase-edge-functions --format '{{.State.Status}}'

# Check why container stopped
docker inspect supabase-edge-functions --format '{{.State.ExitCode}}'

# View container's last error
docker logs --tail 100 supabase-edge-functions | grep -i error

# Execute command in running container
docker exec -it supabase-edge-functions sh

# Check resource usage
docker stats supabase-edge-functions --no-stream
```

### Common Issues

**Container won't start:**
```bash
# Check logs for error
docker logs supabase-edge-functions

# Verify port isn't in use
netstat -tulpn | grep 8000

# Check dependencies
docker compose -p localai ps
```

**Environment variables missing:**
```bash
# Verify in .env file
cat /root/workdir/n8n-installer/supabase/docker/.env | grep VARIABLE_NAME

# Verify in compose config
docker compose -p localai config | grep VARIABLE_NAME

# Verify in running container
docker exec supabase-edge-functions env | grep VARIABLE_NAME
```

## Maintenance

### Updating Services

```bash
# Pull latest images
cd /root/workdir/n8n-installer/supabase/docker
docker compose -p localai pull

# Recreate with new images
docker compose -p localai up -d
```

### Backup and Restore

**Database Backup:**
```bash
# Backup
docker exec supabase-db pg_dump -U postgres postgres > backup.sql

# Restore
cat backup.sql | docker exec -i supabase-db psql -U postgres postgres
```

**Volume Backup:**
```bash
# Backup functions
tar -czf functions-backup.tar.gz /root/workdir/n8n-installer/supabase/docker/volumes/functions/

# Restore functions
tar -xzf functions-backup.tar.gz -C /root/workdir/n8n-installer/supabase/docker/volumes/
```

### Cleaning Up

```bash
# Remove stopped containers
docker compose -p localai rm

# Remove unused images
docker image prune

# Remove unused volumes (⚠️ DANGEROUS)
docker volume prune

# Remove everything unused (⚠️ VERY DANGEROUS)
docker system prune -a
```

## Best Practices

1. **Always use `-p localai`** when running docker-compose commands
2. **Test changes on non-production first** - Container recreation can cause downtime
3. **Backup before major changes** - Especially database and volumes
4. **Use `--no-deps`** when restarting single service to avoid cascade restarts
5. **Check logs after changes** - Verify service started correctly
6. **Document infrastructure changes** - Update this file when modifying setup
7. **Use `--force-recreate` sparingly** - Only when config actually changed
8. **Monitor resource usage** - Use `docker stats` to check memory/CPU

## Quick Reference

```bash
# Restart Edge Functions after code change
cd /root/workdir/n8n-installer/supabase/docker
docker compose -p localai restart functions

# Add new environment variable
echo 'NEW_VAR="value"' >> /root/workdir/n8n-installer/supabase/docker/.env
# Edit docker-compose.yml to add NEW_VAR: ${NEW_VAR}
docker compose -p localai up -d --no-deps --force-recreate functions

# View service logs
docker compose -p localai logs -f functions

# Check all services status
docker compose -p localai ps

# Access container shell
docker exec -it supabase-edge-functions sh

# Verify environment variable
docker exec supabase-edge-functions env | grep VAR_NAME
```

---

## Supabase Storage Configuration

### Overview

Supabase Storage container uses **S3 backend** (Timeweb.cloud) instead of local filesystem for file storage.

**Critical info:**
- **Storage backend**: S3 (not local filesystem)
- **S3 Provider**: Timeweb.cloud
- **Bucket**: `68aeef5d-china-students-portal-dev`
- **Container**: `supabase-storage`
- **Configured**: 2025-10-11 (TASK-007)

### Environment Variables for Storage

Location: `/root/workdir/n8n-installer/supabase/docker/.env`

```bash
# S3 Backend Configuration
S3_PROTOCOL=https
S3_ENDPOINT=s3.twcstorage.ru
S3_REGION=ru-1
S3_BUCKET=68aeef5d-china-students-portal-dev
S3_ACCESS_KEY_ID=2CGEO25MLUUSM64FS95D
S3_SECRET_ACCESS_KEY=uh1QHNnTaTzH384dDEJNFByNl209yr4Na0qnOFQk
```

### Docker Compose Configuration

In `docker-compose.yml`, the `storage` service environment:

```yaml
storage:
  image: supabase/storage-api:v1.5.1
  environment:
    STORAGE_BACKEND: s3              # ← CRITICAL: s3 mode (not file)
    TENANT_ID: stub                  # Always "stub" for self-hosted
    REGION: ${S3_REGION}
    GLOBAL_S3_BUCKET: ${S3_BUCKET}
    GLOBAL_S3_PROTOCOL: ${S3_PROTOCOL}
    GLOBAL_S3_ENDPOINT: ${S3_ENDPOINT}
    AWS_ACCESS_KEY_ID: ${S3_ACCESS_KEY_ID}
    AWS_SECRET_ACCESS_KEY: ${S3_SECRET_ACCESS_KEY}
    FILE_SIZE_LIMIT: 52428800        # 50MB
    # ... other settings
```

**Important:** `STORAGE_BACKEND: s3` is the key setting that enables S3 mode.

### Storage Structure in S3

```
s3://68aeef5d-china-students-portal-dev/
└── stub/                           # TENANT_ID prefix
    ├── documents/                  # Private bucket (student documents)
    │   └── {user_id}/              # Per-user folders
    │       └── {timestamp}_{filename}
    └── useful-files/               # Public bucket (shared files)
        ├── guides/                 # Categories
        ├── forms/
        ├── presentations/
        └── other/
```

### Restarting Storage Container

After changing S3 credentials or configuration:

```bash
cd /root/workdir/n8n-installer/supabase/docker

# Restart storage
docker compose -p localai restart storage

# Verify S3 mode is active
docker logs supabase-storage | grep -i "Storage backend"
# Should show: "Storage backend: s3"

# Check S3 environment variables
docker exec supabase-storage env | grep -E 'S3|STORAGE'
```

### Verifying S3 Connection

```bash
# Check storage container logs for errors
docker logs supabase-storage --tail 50

# Look for:
# ✅ "Storage backend: s3"
# ✅ "Connected to S3 endpoint"
# ❌ "S3 connection error"
# ❌ "Failed to connect to S3"

# Test S3 endpoint connectivity from container
docker exec supabase-storage wget -qO- https://s3.twcstorage.ru
# Should return 403 (expected without credentials in URL)
```

### Troubleshooting Storage

**Problem: Files not uploading**

1. Check S3 credentials:
   ```bash
   cat /root/workdir/n8n-installer/supabase/docker/.env | grep S3_
   ```

2. Check storage logs:
   ```bash
   docker logs supabase-storage | grep -i error
   ```

3. Verify STORAGE_BACKEND:
   ```bash
   docker exec supabase-storage env | grep STORAGE_BACKEND
   # Should be: STORAGE_BACKEND=s3
   ```

4. Test S3 connectivity:
   ```bash
   curl -I https://s3.twcstorage.ru
   # Should return 200 or 403 (not connection refused)
   ```

**Problem: Storage backend is "file" instead of "s3"**

Environment variables not loaded correctly. Solution:

```bash
cd /root/workdir/n8n-installer/supabase/docker

# Stop container
docker compose -p localai stop storage

# Remove container
docker compose -p localai rm -f storage

# Recreate with fresh env
docker compose -p localai up -d storage

# Verify
docker logs supabase-storage | grep "Storage backend"
```

**Problem: 403 Forbidden errors from S3**

Check:
1. S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY are correct
2. S3_BUCKET name matches actual bucket in Timeweb
3. Bucket permissions allow the operations

**Problem: Files saved locally instead of S3**

`STORAGE_BACKEND` might be set to `file`. Check:

```bash
docker compose -p localai config | grep -A 30 "storage:"
# Look for: STORAGE_BACKEND: s3
```

If `file` mode, edit `docker-compose.yml`:
```yaml
storage:
  environment:
    STORAGE_BACKEND: s3  # Change from "file" to "s3"
```

Then recreate:
```bash
docker compose -p localai up -d --force-recreate storage
```

### Backup of docker-compose.yml

Before modifying docker-compose.yml, a backup was created:

```bash
# Backup location
/root/workdir/n8n-installer/supabase/docker/docker-compose.yml.backup

# Restore if needed
cp docker-compose.yml.backup docker-compose.yml
docker compose -p localai restart storage
```

### More Information

For detailed storage architecture, file naming conventions, and troubleshooting:
- [Storage Architecture Documentation](./storage-architecture.md)
- [Supabase Storage Configuration](./supabase.md#storage-configuration)

---

## China Campus Guide Application

### Overview

China Campus Guide is deployed as a Docker container running Vite dev server with hot module replacement (HMR). The application is exposed via Caddy reverse proxy with automatic HTTPS from Let's Encrypt.

**Access URL**: https://app-dev.portalchina.ru

### Architecture

```
Browser (HTTPS)
    ↓
Caddy (SSL termination, reverse proxy)
    ↓
china-campus-guide:8080 (Vite dev server)
    ↓
supabase-kong:8000 (via Docker network)
```

### Docker Configuration

**Location**: `/root/workdir/china-campus-guide/`

**Files**:
- `Dockerfile` - Multi-stage build with dependency caching
- `docker-compose.yml` - Service orchestration
- `.dockerignore` - Build optimization
- `vite.config.ts` - Vite dev server configuration for proxy

**Container Name**: `china-campus-guide`

**Network**: `localai_default` (shared with Supabase)

### Dockerfile Structure

Multi-stage build for optimal performance:

```dockerfile
# Stage 1: Dependencies (cached separately from code)
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Stage 2: Development
FROM node:20-alpine AS dev
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 8080
CMD ["npm", "run", "dev"]
```

**Key features**:
- Dependencies cached in separate layer (rebuild only when package.json changes)
- Node 20 Alpine (minimal base image ~120MB)
- Code copied after dependencies (changes don't trigger full rebuild)

### docker-compose.yml

```yaml
services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
      target: dev
    container_name: china-campus-guide
    ports:
      - "8080:8080"
    volumes:
      # Hot reload - code changes apply immediately
      - ./src:/app/src
      - ./public:/app/public
      - ./index.html:/app/index.html
      - ./vite.config.ts:/app/vite.config.ts
      - ./tsconfig.json:/app/tsconfig.json
      - ./tsconfig.app.json:/app/tsconfig.app.json
      - ./tailwind.config.ts:/app/tailwind.config.ts
      - ./postcss.config.js:/app/postcss.config.js
      # Exclude node_modules from volume for performance
      - /app/node_modules
    environment:
      # HTTPS URL for browser (avoid Mixed Content warnings)
      - VITE_SUPABASE_URL=${VITE_SUPABASE_URL:-https://supabase.app-dev.portalchina.ru}
      - VITE_SUPABASE_ANON_KEY=${VITE_SUPABASE_ANON_KEY}
    networks:
      - localai_default
    restart: unless-stopped

networks:
  localai_default:
    external: true
```

**Important notes**:
- Volume mapping enables hot reload without container restart
- `node_modules` excluded from volume for performance
- Environment variables use HTTPS URLs (browser security requirement)
- Connected to `localai_default` network to access Supabase services

### Vite Configuration

File: `vite.config.ts`

```typescript
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    strictPort: true,
    origin: 'https://app-dev.portalchina.ru',
    hmr: {
      host: 'app-dev.portalchina.ru',
      clientPort: 443,
      protocol: 'wss',
    },
  },
  // ...
}));
```

**Key settings**:
- `origin` - Tells Vite the public URL (for asset loading)
- `hmr.protocol: 'wss'` - WebSocket Secure for HMR over HTTPS
- `hmr.clientPort: 443` - HMR connects through Caddy on port 443
- `hmr.host` - Public domain for WebSocket connection

### Caddy Configuration

File: `/root/workdir/n8n-installer/Caddyfile`

```caddyfile
# China Campus Guide Application
{$APP_HOSTNAME} {
    reverse_proxy china-campus-guide:8080 {
        # Support WebSocket for Vite HMR
        header_up Upgrade {http.request.header.Upgrade}
        header_up Connection {http.request.header.Connection}
    }
}
```

**Environment variable** in `/root/workdir/n8n-installer/.env`:
```bash
APP_HOSTNAME=app-dev.portalchina.ru
```

**Environment variable** in `/root/workdir/n8n-installer/docker-compose.yml`:
```yaml
caddy:
  environment:
    - APP_HOSTNAME=${APP_HOSTNAME}
    # ... other variables
```

**Features**:
- Automatic HTTPS with Let's Encrypt
- WebSocket support for Vite HMR
- Proper header forwarding for upgrades

### Common Operations

#### Start Application

```bash
# From project root
cd /root/workdir/china-campus-guide
docker compose up -d
```

#### Stop Application

```bash
docker compose down
```

#### Restart Application

```bash
# Quick restart (configuration unchanged)
docker compose restart app

# Full recreate (after dependency changes)
docker compose up -d --build
```

#### View Logs

```bash
# Real-time logs
docker logs -f china-campus-guide

# Last 50 lines
docker logs --tail 50 china-campus-guide

# Via docker-compose
docker compose logs -f app
```

#### Update Code (Hot Reload)

Code changes in mounted directories apply automatically:
- `src/` - Application source code
- `public/` - Static assets
- Configuration files (vite.config.ts, tailwind.config.ts, etc.)

**No restart needed!** Vite HMR updates browser automatically.

#### Update Dependencies

When `package.json` changes:

```bash
# Rebuild image with new dependencies
docker compose up -d --build

# Or force recreate
docker compose up -d --force-recreate app
```

#### Access Container Shell

```bash
docker exec -it china-campus-guide sh

# Inside container
npm --version
node --version
ls -la /app
```

#### Check Environment Variables

```bash
docker exec china-campus-guide env | grep VITE
```

### Environment Variables

Application uses `VITE_` prefixed variables (injected at runtime by Vite):

**Project `.env`** (`/root/workdir/china-campus-guide/.env`):
```bash
# For browser - must be HTTPS to avoid Mixed Content
VITE_SUPABASE_URL=https://supabase.app-dev.portalchina.ru
VITE_SUPABASE_ANON_KEY=eyJhbGc...

# For migrations - direct DB connection (host only)
SUPABASE_DB_URL=postgresql://postgres.1000:password@localhost:6543/postgres
PGSSLMODE=disable
```

**Important**:
- Browser uses HTTPS URL through Caddy
- Docker services communicate internally via HTTP (secure within network)
- VITE_ variables are embedded in browser bundle at build time

### SSL/TLS Configuration

**Certificate**: Automatically issued by Let's Encrypt via Caddy
**Renewal**: Automatic (Caddy handles it)
**Valid for**: 90 days (auto-renewed at ~60 days)

**Certificate chain**:
```
ISRG Root X1 (Root CA)
  └─ E8 (Intermediate CA)
      └─ app-dev.portalchina.ru (End-entity certificate)
```

**View certificate**:
```bash
curl -vI https://app-dev.portalchina.ru 2>&1 | grep -i "certificate\|issuer"
```

### Troubleshooting

#### Application not accessible

```bash
# Check container status
docker ps | grep china-campus-guide

# Check logs for errors
docker logs china-campus-guide --tail 50

# Check Caddy logs
docker logs caddy --tail 50

# Verify network connectivity
docker exec caddy wget -qO- http://china-campus-guide:8080/
```

#### Hot reload not working

```bash
# Restart container to reload Vite config
docker restart china-campus-guide

# Check Vite HMR WebSocket connection in browser console
# Should see: [vite] connected.

# Verify volume mounts
docker inspect china-campus-guide --format '{{json .Mounts}}' | jq
```

#### Mixed Content warnings

Ensure all URLs use HTTPS in browser:
```bash
# Check VITE_SUPABASE_URL
docker exec china-campus-guide env | grep VITE_SUPABASE_URL

# Should be: https://supabase.app-dev.portalchina.ru
# NOT: http://localhost:8000
```

If wrong, update `docker-compose.yml` environment and recreate:
```bash
docker compose up -d --force-recreate app
```

#### SSL certificate errors

```bash
# Check Caddy logs for Let's Encrypt errors
docker logs caddy | grep -i "acme\|certificate\|error"

# Verify domain resolves correctly
dig app-dev.portalchina.ru

# Test HTTPS
curl -vI https://app-dev.portalchina.ru
```

#### Build failures

```bash
# Check Docker build logs
docker compose build app

# Clear cache and rebuild
docker compose build --no-cache app

# Check .dockerignore isn't excluding required files
cat .dockerignore
```

### Performance Optimization

**Build performance**:
- Dependencies cached in separate Docker layer
- Only rebuilds when `package.json` changes
- Source code changes don't trigger dependency reinstall

**Runtime performance**:
- `node_modules` excluded from volume (native filesystem performance)
- Hot reload only for source files
- Vite's fast HMR over WebSocket

**Network performance**:
- Containers communicate via internal Docker network (no external routing)
- Caddy caches static assets
- HTTP/2 enabled by default

### Backup and Recovery

**Code**: Version controlled in Git
**Dependencies**: Defined in `package.json` (reproducible)
**Configuration**: All files in repository

**Recovery process**:
```bash
cd /root/workdir/china-campus-guide
git pull
docker compose up -d --build
```

No data to backup - stateless application (all data in Supabase).

### Monitoring

**Health check**:
```bash
# Application responds
curl -I https://app-dev.portalchina.ru

# Container running
docker ps | grep china-campus-guide

# Resource usage
docker stats china-campus-guide --no-stream
```

**Logs**:
```bash
# Application logs (Vite output)
docker logs -f china-campus-guide

# Caddy access logs
docker logs -f caddy | grep app-dev.portalchina.ru
```

### Security

**Browser to Caddy**: HTTPS with Let's Encrypt certificate
**Caddy to Container**: HTTP over internal Docker network (isolated)
**Container to Supabase**: HTTP over internal Docker network (isolated)
**Supabase API**: JWT-based authentication, Row Level Security (RLS)

**No direct database access** from browser - all queries go through Supabase API with RLS policies.

### Quick Reference

```bash
# Start
docker compose up -d

# Stop
docker compose down

# Restart (quick)
docker compose restart app

# Rebuild (after package.json change)
docker compose up -d --build

# Logs
docker logs -f china-campus-guide

# Shell access
docker exec -it china-campus-guide sh

# Check env
docker exec china-campus-guide env | grep VITE

# Force recreate
docker compose up -d --force-recreate app
```
