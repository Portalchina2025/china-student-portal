#!/bin/bash

##############################################################################
# China Student Portal - Create First Admin User
# Создаёт первого админа в системе
##############################################################################

set -e

echo "======================================================================"
echo "👤 Creating First Admin User"
echo "======================================================================"
echo ""

# Check if .env exists
if [ ! -f ".env" ]; then
  echo "❌ .env file not found!"
  exit 1
fi

# Load environment
source .env

# Check required variables
if [ -z "$SUPABASE_HOSTNAME" ] || [ -z "$FIRST_ADMIN_EMAIL" ] || [ -z "$FIRST_ADMIN_PASSWORD" ]; then
  echo "❌ Missing required environment variables:"
  echo "   SUPABASE_HOSTNAME, FIRST_ADMIN_EMAIL, FIRST_ADMIN_PASSWORD"
  exit 1
fi

API_URL="https://${SUPABASE_HOSTNAME}/functions/v1/create-first-admin"

# If using http (dev), use http
if [[ $SUPABASE_HOSTNAME == *"localhost"* ]] || [[ $SUPABASE_HOSTNAME == *"127.0.0.1"* ]]; then
  API_URL="http://${SUPABASE_HOSTNAME}/functions/v1/create-first-admin"
fi

echo "📧 Admin email: ${FIRST_ADMIN_EMAIL}"
echo "🔑 Admin password: ${FIRST_ADMIN_PASSWORD}"
echo "🌐 API endpoint: ${API_URL}"
echo ""

read -p "Create admin user? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "❌ Cancelled"
  exit 1
fi

echo ""
echo "🚀 Creating admin user..."

RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ANON_KEY}" \
  -d "{\"email\":\"${FIRST_ADMIN_EMAIL}\",\"password\":\"${FIRST_ADMIN_PASSWORD}\"}")

HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
  echo "   ✅ Admin user created successfully!"
  echo ""
  echo "📋 Login credentials:"
  echo "   Email:    ${FIRST_ADMIN_EMAIL}"
  echo "   Password: ${FIRST_ADMIN_PASSWORD}"
  echo ""
  echo "⚠️  IMPORTANT: Change the password after first login!"
else
  echo "   ❌ Failed to create admin user"
  echo "   HTTP Status: $HTTP_CODE"
  echo "   Response: $BODY"
  exit 1
fi

echo ""
echo "======================================================================"
echo "✅ First admin created!"
echo "======================================================================"
echo ""
