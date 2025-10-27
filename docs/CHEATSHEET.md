# Quick Reference Cheatsheet

## Database Operations

```bash
# Apply migrations
source .env && supabase db push --db-url "$SUPABASE_DB_URL"

# Dump schema
source .env && supabase db dump --db-url "$SUPABASE_DB_URL" --schema public

# Create new migration
supabase migration new migration_name
```

## Edge Functions

```bash
# Deploy function (copy to volume)
cp -r deployment/supabase/functions/function-name /root/workdir/n8n-installer/supabase/docker/volumes/functions/

# Restart to reload
cd /root/workdir/n8n-installer/supabase/docker
docker compose -p localai restart functions

# View logs
docker logs -f supabase-edge-functions

# Test function
curl http://localhost:8000/functions/v1/function-name
```

## Container Management

```bash
# Navigate to compose directory
cd /root/workdir/n8n-installer/supabase/docker

# Restart service
docker compose -p localai restart functions

# Stop service
docker compose -p localai stop functions

# Remove and recreate
docker compose -p localai stop functions
docker compose -p localai rm -f functions
docker compose -p localai up -d --no-deps functions

# View all services
docker compose -p localai ps

# View logs
docker compose -p localai logs -f functions
```

## Environment Variables

```bash
# View container env
docker exec supabase-edge-functions env

# Check specific variable
docker exec supabase-edge-functions env | grep VARIABLE_NAME

# Edit Docker .env
vim /root/workdir/n8n-installer/supabase/docker/.env

# After editing .env and docker-compose.yml
docker compose -p localai up -d --no-deps --force-recreate functions
```

## Debugging

```bash
# Check if container running
docker ps | grep supabase-edge-functions

# View recent logs
docker logs --tail 50 supabase-edge-functions

# Check container health
docker inspect supabase-kong --format '{{.State.Health.Status}}'

# Enter container shell
docker exec -it supabase-edge-functions sh

# Check mounts
docker inspect supabase-edge-functions --format '{{json .Mounts}}' | jq
```

## Keys and Secrets

```bash
# Get ANON_KEY
docker exec supabase-kong env | grep SUPABASE_ANON_KEY

# Get SERVICE_ROLE_KEY
docker exec supabase-kong env | grep SUPABASE_SERVICE_KEY

# View all keys
cat /root/workdir/n8n-installer/supabase/docker/.env | grep KEY
```

## Common Locations

```bash
# Project root
/root/workdir/china-student-portal/

# Supabase infrastructure
/root/workdir/n8n-installer/supabase/docker/

# Edge Functions (runtime)
/root/workdir/n8n-installer/supabase/docker/volumes/functions/

# Docker .env
/root/workdir/n8n-installer/supabase/docker/.env

# Docker compose
/root/workdir/n8n-installer/supabase/docker/docker-compose.yml
```

## Frontend

```bash
# Start dev server
npm run dev

# Build
npm run build

# Lint
npm run lint
```

## Remember

- ✅ Always use `source .env && ... --db-url "$SUPABASE_DB_URL"` for database
- ✅ Always use `-p localai` with docker compose
- ✅ Edge Functions need copy + restart (no `supabase functions deploy`)
- ✅ Environment variables MUST be in docker-compose.yml + .env
- ✅ Check logs after every change
