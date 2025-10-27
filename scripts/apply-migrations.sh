#!/bin/bash

##############################################################################
# China Student Portal - Apply Database Migrations
# Применяет все миграции к чистой базе данных
##############################################################################

set -e

echo "======================================================================"
echo "🗄️  Applying Database Migrations"
echo "======================================================================"
echo ""

# Check if .env exists
if [ ! -f ".env" ]; then
  echo "❌ .env file not found!"
  echo "   Please create .env file with SUPABASE_DB_URL"
  exit 1
fi

# Load environment variables
source .env

# Check if SUPABASE_DB_URL is set
if [ -z "$SUPABASE_DB_URL" ]; then
  echo "❌ SUPABASE_DB_URL not set in .env"
  exit 1
fi

echo "📊 Checking database connection..."
if ! psql "$SUPABASE_DB_URL" -c "SELECT 1" &> /dev/null; then
  echo "❌ Cannot connect to database!"
  echo "   Make sure Supabase containers are running:"
  echo "   cd deployment/supabase && docker compose ps"
  exit 1
fi
echo "   ✅ Database connection OK"
echo ""

MIGRATIONS_DIR="deployment/supabase/migrations"

if [ ! -d "$MIGRATIONS_DIR" ]; then
  echo "❌ Migrations directory not found: $MIGRATIONS_DIR"
  exit 1
fi

# Count migrations
TOTAL=$(ls -1 $MIGRATIONS_DIR/*.sql 2>/dev/null | wc -l)
if [ "$TOTAL" -eq 0 ]; then
  echo "❌ No migration files found in $MIGRATIONS_DIR"
  exit 1
fi

echo "📝 Found $TOTAL migration files"
echo ""
echo "⚠️  WARNING: This will modify the database!"
echo "   Database: $SUPABASE_DB_URL"
echo ""
read -p "Continue? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "❌ Aborted"
  exit 1
fi

echo ""
echo "🚀 Applying migrations..."
echo ""

APPLIED=0
FAILED=0

for migration_file in $(ls -1 $MIGRATIONS_DIR/*.sql | sort); do
  filename=$(basename "$migration_file")

  echo -n "   [$((APPLIED + FAILED + 1))/$TOTAL] Applying $filename... "

  if psql "$SUPABASE_DB_URL" -f "$migration_file" &> /tmp/migration_log.txt; then
    echo "✅"
    APPLIED=$((APPLIED + 1))
  else
    echo "❌ FAILED"
    echo ""
    echo "   Error details:"
    cat /tmp/migration_log.txt | head -10
    echo ""
    FAILED=$((FAILED + 1))

    # Ask if continue on error
    read -p "   Continue with remaining migrations? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
      break
    fi
  fi
done

echo ""
echo "======================================================================"
if [ "$FAILED" -eq 0 ]; then
  echo "✅ All migrations applied successfully!"
else
  echo "⚠️  Migrations completed with errors"
fi
echo "======================================================================"
echo ""
echo "📊 Summary:"
echo "   - Applied: $APPLIED"
echo "   - Failed: $FAILED"
echo "   - Total: $TOTAL"
echo ""

# Verify tables
echo "🔍 Verifying database tables..."
TABLE_COUNT=$(psql "$SUPABASE_DB_URL" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';" | xargs)
echo "   ✅ Found $TABLE_COUNT tables in public schema"
echo ""

# List created tables
echo "📋 Created tables:"
psql "$SUPABASE_DB_URL" -c "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT LIKE 'pg_%' ORDER BY tablename;" | grep -v "row"
echo ""

if [ "$FAILED" -eq 0 ]; then
  exit 0
else
  exit 1
fi
