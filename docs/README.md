# China Campus Guide - Documentation

Welcome to the China Campus Guide technical documentation.

## Quick Start

- **New to the project?** Start with [CLAUDE.md](../CLAUDE.md) in the root directory
- **Working with database?** See [Supabase Documentation](supabase.md)
- **Managing containers?** See [Infrastructure Documentation](infra.md)

## Documentation Index

### [Supabase Documentation](supabase.md)
Complete guide for working with the self-hosted Supabase instance:
- Database migrations and schema management
- Edge Functions deployment and configuration
- Authentication keys and secrets
- Common operations and troubleshooting

### [Infrastructure Documentation](infra.md)
Docker container and infrastructure management:
- Docker Compose operations with `-p localai`
- Container lifecycle management
- Environment variable configuration
- Volume and network management
- Debugging and maintenance procedures

## Key Concepts

### Self-Hosted Supabase
This project uses a **self-hosted Supabase** running in Docker, NOT cloud Supabase. This means:
- Cannot use `supabase functions deploy` (must copy to volume)
- Must use `--db-url` parameter for all database operations
- Infrastructure is managed separately in `/root/workdir/n8n-installer/`

### Docker Project: `localai`
All containers run under a single docker-compose project named `localai`:
- **Always** use `-p localai` flag with docker-compose commands
- Project spans multiple compose files but managed as one unit
- Includes Supabase + supporting infrastructure (postgres, redis, etc.)

### Environment Variables
Three levels of environment configuration:
1. **Project `.env`** - Frontend and development settings
2. **Docker `.env`** - Container configuration at `/root/workdir/n8n-installer/supabase/docker/.env`
3. **Compose environment** - Variables passed through docker-compose.yml

## Quick Reference

```bash
# Apply database migrations
source .env && supabase db push --db-url "$SUPABASE_DB_URL"

# Deploy Edge Function
cp -r supabase/functions/my-function /root/workdir/n8n-installer/supabase/docker/volumes/functions/
cd /root/workdir/n8n-installer/supabase/docker
docker compose -p localai restart functions

# View logs
docker logs -f supabase-edge-functions

# Check container status
docker compose -p localai ps
```

## Getting Help

1. Check the relevant documentation page
2. Look for similar issues in troubleshooting sections
3. Verify environment variables and container status
4. Check logs: `docker logs <container-name>`

## Contributing to Documentation

When updating infrastructure or processes:
1. Update the relevant documentation file
2. Add references in [CLAUDE.md](../CLAUDE.md) if needed
3. Keep examples and commands up to date
4. Test commands before documenting them
