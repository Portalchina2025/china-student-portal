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
