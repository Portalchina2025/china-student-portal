#!/bin/bash

##############################################################################
# China Student Portal - Generate Production Secrets
# Генерирует безопасные секреты для production окружения
##############################################################################

set -e

echo "======================================================================"
echo "🔐 Generating Production Secrets"
echo "======================================================================"
echo ""

# Check for required tools
if ! command -v openssl &> /dev/null; then
  echo "❌ openssl not found. Installing..."
  apt-get install -y openssl
fi

if ! command -v docker &> /dev/null; then
  echo "❌ docker not found. Please run setup-system.sh first"
  exit 1
fi

echo "📝 Generating secure random secrets..."
echo ""

# Generate secrets
JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')
POSTGRES_PASSWORD=$(openssl rand -base64 32 | tr -d '\n')
DASHBOARD_PASSWORD=$(openssl rand -base64 24 | tr -d '\n')
FIRST_ADMIN_PASSWORD=$(openssl rand -base64 16 | tr -d '\n')

# Generate JWT tokens using a temporary Docker container
echo "🔑 Generating JWT tokens (ANON_KEY, SERVICE_ROLE_KEY)..."

# Create temporary payload files
ANON_PAYLOAD=$(cat <<EOF
{
  "role": "anon",
  "iss": "supabase",
  "iat": $(date +%s),
  "exp": $(date -d "+316 years" +%s)
}
EOF
)

SERVICE_PAYLOAD=$(cat <<EOF
{
  "role": "service_role",
  "iss": "supabase",
  "iat": $(date +%s),
  "exp": $(date -d "+316 years" +%s)
}
EOF
)

# Use Python to generate JWT tokens (more portable than Docker)
ANON_KEY=$(python3 -c "
import hmac
import hashlib
import base64
import json

secret = '${JWT_SECRET}'
payload = ${ANON_PAYLOAD}

# Encode header and payload
header = base64.urlsafe_b64encode(json.dumps({'alg': 'HS256', 'typ': 'JWT'}).encode()).decode().rstrip('=')
payload_encoded = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip('=')

# Create signature
message = f'{header}.{payload_encoded}'
signature = base64.urlsafe_b64encode(
    hmac.new(secret.encode(), message.encode(), hashlib.sha256).digest()
).decode().rstrip('=')

print(f'{header}.{payload_encoded}.{signature}')
" 2>/dev/null || echo "")

SERVICE_ROLE_KEY=$(python3 -c "
import hmac
import hashlib
import base64
import json

secret = '${JWT_SECRET}'
payload = ${SERVICE_PAYLOAD}

# Encode header and payload
header = base64.urlsafe_b64encode(json.dumps({'alg': 'HS256', 'typ': 'JWT'}).encode()).decode().rstrip('=')
payload_encoded = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip('=')

# Create signature
message = f'{header}.{payload_encoded}'
signature = base64.urlsafe_b64encode(
    hmac.new(secret.encode(), message.encode(), hashlib.sha256).digest()
).decode().rstrip('=')

print(f'{header}.{payload_encoded}.{signature}')
" 2>/dev/null || echo "")

# If Python JWT generation failed, show manual instructions
if [ -z "$ANON_KEY" ] || [ -z "$SERVICE_ROLE_KEY" ]; then
  echo ""
  echo "⚠️  JWT token generation failed. Generate them manually:"
  echo "   Visit: https://supabase.com/docs/guides/self-hosting/docker#api-keys"
  echo "   Or use: https://jwt.io with HS256 algorithm"
  echo ""
  echo "   JWT_SECRET: ${JWT_SECRET}"
  echo ""
  ANON_KEY="<GENERATE_MANUALLY>"
  SERVICE_ROLE_KEY="<GENERATE_MANUALLY>"
fi

# Generate Postgres Connection ID
POSTGRES_TENANT_ID=$(uuidgen | tr '[:upper:]' '[:lower:]')

echo ""
echo "======================================================================"
echo "✅ Secrets Generated!"
echo "======================================================================"
echo ""
echo "📋 Copy these values to your .env file:"
echo ""
echo "# === GENERATED SECRETS ==="
echo "JWT_SECRET=${JWT_SECRET}"
echo ""
echo "ANON_KEY=${ANON_KEY}"
echo ""
echo "SERVICE_ROLE_KEY=${SERVICE_ROLE_KEY}"
echo ""
echo "POSTGRES_PASSWORD=${POSTGRES_PASSWORD}"
echo "POSTGRES_TENANT_ID=${POSTGRES_TENANT_ID}"
echo ""
echo "DASHBOARD_USERNAME=admin"
echo "DASHBOARD_PASSWORD=${DASHBOARD_PASSWORD}"
echo ""
echo "# === FIRST ADMIN USER ==="
echo "FIRST_ADMIN_EMAIL=j0hnni3@id4.tech"
echo "FIRST_ADMIN_PASSWORD=${FIRST_ADMIN_PASSWORD}"
echo ""
echo "# === ENVIRONMENT ==="
echo "NODE_ENV=production"
echo ""
echo "======================================================================"
echo ""
echo "⚠️  IMPORTANT: Save these secrets securely! You won't see them again."
echo ""
echo "Next: Update .env file with these values and your production domains"
echo ""
