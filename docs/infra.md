# Infrastructure Documentation

This document describes the Docker infrastructure setup and how to manage containers, environments, and services.

## Overview

The project uses **Docker Compose** for local development and deployment:

- **Deployment Location**: `/root/workdir/china-student-portal/deployment/`
- **Docker Compose Project**: `supabase` (for Supabase services)
- **Management**: Standard `docker compose` commands

## Architecture

### Project Structure

```
/root/workdir/china-student-portal/
├── deployment/
│   ├── docker-compose.yml           # Main compose file
│   ├── app/                         # Frontend application
│   │   ├── Dockerfile
│   │   └── docker-compose.app.yml
│   ├── caddy/                       # Reverse proxy + SSL
│   │   ├── Caddyfile
│   │   └── docker-compose.caddy.yml
│   ├── monitoring/                  # Prometheus, Grafana
│   │   ├── prometheus.yml
│   │   └── docker-compose.monitoring.yml
│   └── supabase/                    # Supabase stack
│       ├── .env (symlink to ../../.env)
│       ├── volumes/
│       │   ├── db/data/             # PostgreSQL data
│       │   ├── functions/           # Edge Functions
│       │   └── logs/                # Vector logs
│       └── docker-compose.yml
├── supabase/
│   ├── migrations/                  # Database migrations
│   ├── functions/                   # Edge Functions source
│   └── config.toml                  # Supabase CLI config
└── .env                             # Main environment file
```

## Container Management

### Supabase Services

All Supabase containers run under the `supabase` Docker Compose project:

**Location**: `deployment/supabase/`

**Containers**:
- `supabase-kong` (port 8000) - API Gateway
- `supabase-db` (port 5432) - PostgreSQL database
- `supabase-auth` - Authentication service
- `supabase-rest` - REST API (PostgREST)
- `supabase-storage` - File storage (S3 backend: Timeweb.cloud)
- `supabase-functions` - Deno Edge Functions runtime
- `supabase-studio` (port 3000) - Admin UI
- `supabase-realtime` - Real-time subscriptions
- `supabase-meta` - Database metadata
- `supabase-imgproxy` - Image transformation
- `supabase-vector` - Log aggregation

#### Basic Commands

```bash
# Navigate to Supabase directory
cd deployment/supabase

# Start all services
docker compose up -d

# View status
docker compose ps

# Restart a service
docker compose restart functions

# Stop all services
docker compose stop

# View logs
docker compose logs -f kong

# Remove containers (keeps volumes)
docker compose down
```

### Application Service

Frontend React application with Vite dev server.

**Location**: `deployment/app/`

```bash
cd deployment/app

# Start app
docker compose up -d

# Rebuild after dependency changes
docker compose up -d --build

# View logs
docker compose logs -f app
```

### Reverse Proxy (Caddy)

Automatic HTTPS with Let's Encrypt.

**Location**: `deployment/caddy/`

```bash
cd deployment/caddy

# Start Caddy
docker compose up -d

# Reload configuration
docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile

# View access logs
docker compose logs -f caddy
```

### Monitoring Stack

Prometheus, Grafana, Node Exporter, cAdvisor.

**Location**: `deployment/monitoring/`

```bash
cd deployment/monitoring

# Start monitoring
docker compose up -d

# Access Grafana: http://localhost:3000
# Default: admin / <GRAFANA_ADMIN_PASSWORD from .env>
```

## Environment Variables

### Environment File Structure

All environment variables are centralized in **project root `.env`**:

```
/root/workdir/china-student-portal/.env
```

Deployment folders use **symlinks** to reference this file:
```bash
deployment/supabase/.env → ../../.env
deployment/app/.env → ../../.env
```

### Key Environment Variables

**Frontend**:
```bash
VITE_SUPABASE_URL=http://localhost:8000
VITE_SUPABASE_ANON_KEY=<anon-key>
```

**Database**:
```bash
SUPABASE_DB_URL=postgresql://postgres.supabase:<password>@localhost:5432/postgres
POSTGRES_PASSWORD=<db-password>
```

**S3 Storage** (Timeweb.cloud):
```bash
S3_PROTOCOL=https
S3_ENDPOINT=s3.twcstorage.ru
S3_REGION=ru-1
S3_BUCKET=68aeef5d-china-students-portal-dev
S3_ACCESS_KEY_ID=<access-key>
S3_SECRET_ACCESS_KEY=<secret-key>
```

**Edge Functions**:
```bash
RESEND_API_KEY=<resend-api-key>
APP_URL=http://localhost:8080
EMAIL_FROM=noreply@portalchina.ru
```

**JWT Secrets** (generated during setup):
```bash
JWT_SECRET=<jwt-secret>
ANON_KEY=<anon-key>
SERVICE_ROLE_KEY=<service-role-key>
```

### Adding Environment Variables

1. Add to project `.env`:
   ```bash
   NEW_VAR="value"
   ```

2. Restart affected containers:
   ```bash
   cd deployment/supabase
   docker compose restart <service>
   ```

## Volume Management

### Named Volumes

Docker Compose creates named volumes for persistent data:

```bash
# List volumes
docker volume ls | grep supabase

# Inspect volume
docker volume inspect supabase_db-data

# Backup volume
docker run --rm -v supabase_db-data:/data -v $(pwd):/backup alpine tar czf /backup/db-backup.tar.gz /data
```

### Bind Mounts

Some directories are mounted from the host:

**Edge Functions**:
- Host: `deployment/supabase/volumes/functions/`
- Container: `/home/deno/functions`
- Changes on host immediately reflect in container (after restart)

**Database Init Scripts**:
- Host: `deployment/supabase/volumes/db/`
- Container: `/docker-entrypoint-initdb.d/`

## Network Configuration

### Docker Networks

Containers communicate via Docker networks:

```bash
# List networks
docker network ls

# Inspect Supabase network
docker network inspect supabase_default

# Containers in the same network can reach each other by service name
```

### Port Mapping

**Exposed Ports**:
- `8000` - Supabase Kong API Gateway
- `5432` - PostgreSQL (via Supavisor pooler)
- `3000` - Supabase Studio
- `8080` - Frontend application
- `80/443` - Caddy reverse proxy
- `9090` - Prometheus
- `3000` - Grafana

## Supabase Storage Configuration

### S3 Backend

Supabase Storage uses **external S3** (Timeweb.cloud) instead of local filesystem.

**Configuration**: All S3 settings are in project `.env` file.

**Environment Variables**:
```bash
STORAGE_BACKEND=s3
TENANT_ID=stub
GLOBAL_S3_BUCKET=${S3_BUCKET}
GLOBAL_S3_PROTOCOL=${S3_PROTOCOL}
GLOBAL_S3_ENDPOINT=${S3_ENDPOINT}
AWS_ACCESS_KEY_ID=${S3_ACCESS_KEY_ID}
AWS_SECRET_ACCESS_KEY=${S3_SECRET_ACCESS_KEY}
```

### Storage Structure in S3

```
s3://68aeef5d-china-students-portal-dev/
└── stub/                           # TENANT_ID prefix
    ├── documents/                  # Private bucket (student documents)
    │   └── {user_id}/              # Per-user folders
    │       └── {timestamp}_{filename}
    └── useful-files/               # Public bucket (shared files)
        ├── guides/
        ├── forms/
        ├── presentations/
        └── other/
```

### Restarting Storage Container

After changing S3 credentials:

```bash
cd deployment/supabase
docker compose restart storage

# Verify S3 mode is active
docker logs supabase-storage | grep -i "Storage backend"
# Should show: "Storage backend: s3"
```

### Troubleshooting Storage

**Problem: Files not uploading**

1. Check S3 credentials in `.env`
2. Check storage logs:
   ```bash
   docker logs supabase-storage | grep -i error
   ```
3. Verify STORAGE_BACKEND:
   ```bash
   docker exec supabase-storage env | grep STORAGE_BACKEND
   # Should be: STORAGE_BACKEND=s3
   ```

**Problem: Storage backend is "file" instead of "s3"**

Environment variables not loaded. Solution:
```bash
cd deployment/supabase
docker compose stop storage
docker compose rm -f storage
docker compose up -d storage
```

## Logs and Debugging

### Viewing Logs

```bash
# Supabase services
cd deployment/supabase
docker compose logs -f kong
docker compose logs -f functions
docker compose logs -f storage

# Application
cd deployment/app
docker compose logs -f app

# Caddy
cd deployment/caddy
docker compose logs -f caddy
```

### Debugging Container Issues

```bash
# Check if container is running
docker ps | grep supabase

# Check container status
docker inspect supabase-kong --format '{{.State.Status}}'

# Execute command in running container
docker exec -it supabase-kong sh

# Check resource usage
docker stats --no-stream
```

## Maintenance

### Updating Services

```bash
# Pull latest images
cd deployment/supabase
docker compose pull

# Recreate with new images
docker compose up -d
```

### Backup and Restore

**Database Backup**:
```bash
# Backup (using pg_dump)
source .env && docker exec supabase-db pg_dump -U postgres postgres > backup-$(date +%Y%m%d).sql

# Restore
cat backup-20251017.sql | docker exec -i supabase-db psql -U postgres postgres
```

**Edge Functions Backup**:
```bash
# Backup functions
tar -czf functions-backup.tar.gz deployment/supabase/volumes/functions/

# Restore functions
tar -xzf functions-backup.tar.gz -C deployment/supabase/volumes/
cd deployment/supabase
docker compose restart functions
```

**Full Backup Script**:
```bash
#!/bin/bash
BACKUP_DIR="./backups/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

# Database
source .env && docker exec supabase-db pg_dump -U postgres postgres > "$BACKUP_DIR/database.sql"

# Functions
cp -r deployment/supabase/volumes/functions "$BACKUP_DIR/"

# Config
cp .env "$BACKUP_DIR/"
cp supabase/config.toml "$BACKUP_DIR/"

echo "Backup completed: $BACKUP_DIR"
```

### Cleaning Up

```bash
# Remove stopped containers
docker compose down

# Remove unused images
docker image prune

# Remove unused volumes (⚠️ DANGEROUS - deletes data!)
docker volume prune

# Full cleanup (⚠️ VERY DANGEROUS)
docker system prune -a --volumes
```

## Best Practices

1. **Use project `.env` file** - Centralized configuration management
2. **Backup before major changes** - Especially database and functions
3. **Test on development first** - Never change production directly
4. **Check logs after changes** - Verify services started correctly
5. **Monitor resource usage** - Use `docker stats` to check memory/CPU
6. **Document infrastructure changes** - Update this file when modifying setup
7. **Version control** - Keep deployment configs in git (except .env)

## Quick Reference

```bash
# Start all services
cd deployment
docker compose up -d

# Restart Supabase services
cd deployment/supabase
docker compose restart

# Restart Edge Functions after code change
cd deployment/supabase
docker compose restart functions

# View all running containers
docker ps

# View logs for specific service
docker logs -f supabase-kong

# Access container shell
docker exec -it supabase-db sh

# Check environment variable
docker exec supabase-functions env | grep RESEND_API_KEY

# Backup database
source .env && docker exec supabase-db pg_dump -U postgres postgres > backup.sql
```

## Initial Setup

### First Time Setup

1. **Generate Supabase secrets**:
   ```bash
   cd deployment/supabase
   ./generate-new-secrets.sh
   ```

2. **Copy secrets to project `.env`**:
   ```bash
   # Copy generated values from deployment/supabase/.env to project .env
   cat deployment/supabase/.env >> .env
   ```

3. **Start Supabase**:
   ```bash
   cd deployment/supabase
   docker compose up -d
   ```

4. **Apply migrations**:
   ```bash
   cd /root/workdir/china-student-portal
   source .env && supabase db push --db-url "$SUPABASE_DB_URL"
   ```

5. **Deploy Edge Functions**:
   ```bash
   cp -r deployment/supabase/functions/* deployment/supabase/volumes/functions/
   cd deployment/supabase
   docker compose restart functions
   ```

6. **Access Supabase Studio**:
   - URL: http://localhost:3000
   - Email: tech@portalchina.ru (or your DASHBOARD_USERNAME)
   - Password: Check `.env` for DASHBOARD_PASSWORD

### Reset Setup

If you need to start fresh:

```bash
cd deployment/supabase
./reset.sh
```

This will:
- Stop all containers
- Remove all volumes (⚠️ deletes all data)
- Regenerate secrets
- Start fresh instance

---

For more detailed information about Supabase operations, see [Supabase Documentation](./supabase.md).
