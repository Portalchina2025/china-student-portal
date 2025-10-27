#!/bin/bash

##############################################################################
# China Student Portal - Production Deployment Script
# Полный деплой production окружения
##############################################################################

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

echo "======================================================================"
echo "🚀 China Student Portal - Production Deployment"
echo "======================================================================"
echo ""
echo "📁 Project root: $PROJECT_ROOT"
echo ""

# Check if .env exists
if [ ! -f ".env" ]; then
  echo "❌ .env file not found!"
  echo ""
  echo "🔧 Run the interactive setup to create .env file:"
  echo "   bash scripts/setup-env.sh"
  echo ""
  exit 1
fi

# Load environment
source .env

# Validate required variables
REQUIRED_VARS=(
  "APP_HOSTNAME"
  "SUPABASE_HOSTNAME"
  "LETSENCRYPT_EMAIL"
  "JWT_SECRET"
  "ANON_KEY"
  "SERVICE_ROLE_KEY"
  "POSTGRES_PASSWORD"
)

echo "🔍 Validating environment variables..."
MISSING=()
for var in "${REQUIRED_VARS[@]}"; do
  if [ -z "${!var}" ]; then
    MISSING+=("$var")
  fi
done

if [ ${#MISSING[@]} -gt 0 ]; then
  echo "❌ Missing required environment variables:"
  for var in "${MISSING[@]}"; do
    echo "   - $var"
  done
  echo ""
  echo "Please update your .env file"
  exit 1
fi
echo "   ✅ All required variables present"
echo ""

# Show deployment info
echo "======================================================================"
echo "📋 Deployment Configuration"
echo "======================================================================"
echo "Application URL:  https://${APP_HOSTNAME}"
echo "Supabase API URL: https://${SUPABASE_HOSTNAME}"
echo "Let's Encrypt:    ${LETSENCRYPT_EMAIL}"
echo ""
echo "⚠️  This will deploy the production environment!"
echo ""
read -p "Continue? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "❌ Deployment cancelled"
  exit 1
fi

echo ""
echo "======================================================================"
echo "🐳 Step 1/6: Starting Supabase containers"
echo "======================================================================"
cd "$PROJECT_ROOT/deployment/supabase"

echo "   Pulling latest images..."
docker compose pull

echo "   Starting containers..."
docker compose up -d

echo "   Waiting for services to be healthy (60s)..."
sleep 10
for i in {1..5}; do
  echo -n "   Checking health... "
  HEALTHY=$(docker compose ps --format json | jq -r 'select(.Health == "healthy") | .Name' | wc -l)
  TOTAL=$(docker compose ps --format json | jq -r '.Name' | wc -l)
  echo "$HEALTHY/$TOTAL healthy"

  if [ "$HEALTHY" -eq "$TOTAL" ]; then
    break
  fi

  if [ $i -lt 5 ]; then
    sleep 10
  fi
done

echo ""
docker compose ps
echo ""

echo "======================================================================"
echo "🗄️  Step 2/6: Applying database migrations"
echo "======================================================================"
cd "$PROJECT_ROOT"

# Wait a bit more for DB to be ready
echo "   Waiting for database to be ready..."
sleep 5

if [ -f "scripts/apply-migrations.sh" ]; then
  bash scripts/apply-migrations.sh
else
  echo "⚠️  Migration script not found, applying manually..."
  for migration in deployment/supabase/migrations/*.sql; do
    filename=$(basename "$migration")
    echo "   Applying $filename..."
    psql "$SUPABASE_DB_URL" -f "$migration" || echo "   ⚠️  Warning: $filename may have failed"
  done
fi

echo ""
echo "======================================================================"
echo "📦 Step 3/6: Restarting Edge Functions"
echo "======================================================================"

echo "   Edge Functions are already in volumes/functions/"
echo "   Restarting functions container to apply any changes..."
cd "$PROJECT_ROOT/deployment/supabase"
docker compose restart functions

echo "   Waiting for functions to be ready..."
sleep 5

echo ""
echo "======================================================================"
echo "🎨 Step 4/6: Building and starting application"
echo "======================================================================"
cd "$PROJECT_ROOT/deployment"

echo "   Building application container..."
docker compose build app --no-cache

echo "   Starting application..."
docker compose up -d app

echo "   Waiting for application to start..."
sleep 5

# Check if app is running
if docker compose ps app | grep -q "Up"; then
  echo "   ✅ Application started"
else
  echo "   ❌ Application failed to start"
  docker compose logs app --tail=20
  exit 1
fi

echo ""
echo "======================================================================"
echo "🔒 Step 5/6: Starting Caddy (SSL/HTTPS)"
echo "======================================================================"

echo "   Starting Caddy reverse proxy..."
docker compose up -d caddy

echo "   Waiting for SSL certificates (this may take 30-60s)..."
sleep 10

# Check Caddy logs for certificate acquisition
echo "   Checking SSL status..."
docker compose logs caddy 2>&1 | grep -i "certificate" | tail -5 || echo "   (checking...)"

sleep 5

if docker compose ps caddy | grep -q "Up"; then
  echo "   ✅ Caddy started"
  echo "   🔐 SSL certificates will be obtained automatically"
else
  echo "   ❌ Caddy failed to start"
  docker compose logs caddy --tail=20
  exit 1
fi

echo ""
echo "======================================================================"
echo "👤 Step 6/7: Creating first admin user"
echo "======================================================================"
cd "$PROJECT_ROOT"

if [ -n "$FIRST_ADMIN_EMAIL" ] && [ -n "$FIRST_ADMIN_PASSWORD" ]; then
  echo "   Creating admin: $FIRST_ADMIN_EMAIL"
  echo "   Waiting for Edge Functions to be ready..."
  sleep 10

  if bash scripts/create-first-admin.sh; then
    echo "   ✅ Admin created successfully"
  else
    echo "   ⚠️  Failed to create admin automatically"
    echo "   You can create it manually later using scripts/create-first-admin.sh"
  fi
else
  echo "   ⏭️  Skipping (FIRST_ADMIN_EMAIL or FIRST_ADMIN_PASSWORD not set)"
fi

echo ""
echo "======================================================================"
echo "📊 Step 7/7: Starting monitoring (optional)"
echo "======================================================================"
cd "$PROJECT_ROOT/deployment"

read -p "Start monitoring stack (Grafana/Prometheus)? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo "   Starting monitoring..."
  docker compose up -d prometheus grafana node-exporter cadvisor postgresus
  echo "   ✅ Monitoring started"
  echo "   📊 Grafana will be available at: https://${GRAFANA_HOSTNAME:-monitoring.${APP_HOSTNAME}}"
else
  echo "   ⏭️  Skipping monitoring"
fi

echo ""
echo "======================================================================"
echo "✅ Deployment Complete!"
echo "======================================================================"
echo ""
echo "🎉 Your application is now running!"
echo ""
echo "📍 URLs:"
echo "   Application:     https://${APP_HOSTNAME}"
echo "   Supabase API:    https://${SUPABASE_HOSTNAME}"
echo "   Supabase Studio: http://$(hostname -I | awk '{print $1}'):3000"
if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo "   Grafana:         https://${GRAFANA_HOSTNAME:-monitoring.${APP_HOSTNAME}}"
fi
echo ""
echo "🔐 Next steps:"
echo "   1. Wait 1-2 minutes for SSL certificates to be issued"
echo "   2. Test the application: curl https://${APP_HOSTNAME}"
echo "   3. Create first admin via Edge Function:"
echo "      curl -X POST https://${SUPABASE_HOSTNAME}/functions/v1/create-first-admin \\"
echo "           -H 'Content-Type: application/json' \\"
echo "           -d '{\"email\":\"admin@example.com\",\"password\":\"SecurePassword123!\"}'"
echo ""
echo "📊 Check status:"
echo "   cd deployment && docker compose ps"
echo ""
echo "📝 View logs:"
echo "   cd deployment && docker compose logs -f app"
echo "   cd deployment && docker compose logs -f caddy"
echo "   cd deployment/supabase && docker compose logs -f kong"
echo ""
echo "🔄 Restart services:"
echo "   cd deployment && docker compose restart <service>"
echo "   cd deployment/supabase && docker compose restart"
echo ""
echo "======================================================================"
echo ""
