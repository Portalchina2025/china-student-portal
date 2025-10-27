#!/bin/bash

##############################################################################
# China Student Portal - Interactive Environment Setup
# Интерактивная настройка окружения и генерация .env файла
##############################################################################

set -e

echo "======================================================================"
echo "🚀 China Student Portal - Environment Setup"
echo "======================================================================"
echo ""

# Check for required tools
if ! command -v openssl &> /dev/null; then
  echo "❌ openssl not found. Installing..."
  apt-get install -y openssl >/dev/null 2>&1
fi

if ! command -v python3 &> /dev/null; then
  echo "❌ python3 not found. Installing..."
  apt-get install -y python3 >/dev/null 2>&1
fi

if ! command -v uuidgen &> /dev/null; then
  echo "❌ uuid-runtime not found. Installing..."
  apt-get install -y uuid-runtime >/dev/null 2>&1
fi

# Check if .env already exists
if [ -f ".env" ]; then
  echo "⚠️  .env file already exists!"
  echo ""
  read -p "Overwrite existing .env? (y/N): " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Setup cancelled"
    exit 1
  fi
  # Backup existing .env
  cp .env .env.backup.$(date +%Y%m%d-%H%M%S)
  echo "✅ Existing .env backed up"
  echo ""
fi

echo "======================================================================"
echo "📝 Step 1/4: Environment Configuration"
echo "======================================================================"
echo ""

# Ask for environment
echo "Выбери окружение:"
echo "  1) production   - Production сервер"
echo "  2) development  - Development сервер"
echo "  3) staging      - Staging сервер"
echo ""
read -p "Окружение [1]: " ENV_CHOICE
ENV_CHOICE=${ENV_CHOICE:-1}

case $ENV_CHOICE in
  1) NODE_ENV="production" ;;
  2) NODE_ENV="development" ;;
  3) NODE_ENV="staging" ;;
  *) NODE_ENV="production" ;;
esac

echo "✅ Selected: $NODE_ENV"
echo ""

echo "======================================================================"
echo "🌐 Step 2/4: Domain Configuration"
echo "======================================================================"
echo ""

# Ask for base domain
read -p "Основной домен (например: portalchina.ru): " BASE_DOMAIN

if [ -z "$BASE_DOMAIN" ]; then
  echo "❌ Домен не может быть пустым"
  exit 1
fi

# Generate subdomains
if [ "$NODE_ENV" = "production" ]; then
  APP_HOSTNAME="app.${BASE_DOMAIN}"
  SUPABASE_HOSTNAME="api.${BASE_DOMAIN}"
  GRAFANA_HOSTNAME="monitoring.${BASE_DOMAIN}"
else
  APP_HOSTNAME="app-${NODE_ENV}.${BASE_DOMAIN}"
  SUPABASE_HOSTNAME="api-${NODE_ENV}.${BASE_DOMAIN}"
  GRAFANA_HOSTNAME="monitoring-${NODE_ENV}.${BASE_DOMAIN}"
fi

echo ""
echo "✅ Домены сконфигурированы:"
echo "   App:        $APP_HOSTNAME"
echo "   API:        $SUPABASE_HOSTNAME"
echo "   Monitoring: $GRAFANA_HOSTNAME"
echo ""

# Email for Let's Encrypt
read -p "Email для SSL сертификатов (Let's Encrypt): " LETSENCRYPT_EMAIL

if [ -z "$LETSENCRYPT_EMAIL" ]; then
  LETSENCRYPT_EMAIL="admin@${BASE_DOMAIN}"
  echo "   Using default: $LETSENCRYPT_EMAIL"
fi

# Email FROM for notifications
read -p "Email отправителя (для уведомлений) [noreply@${BASE_DOMAIN}]: " EMAIL_FROM
EMAIL_FROM=${EMAIL_FROM:-noreply@${BASE_DOMAIN}}

echo ""

echo "======================================================================"
echo "🔐 Step 3/4: External Services"
echo "======================================================================"
echo ""

# Resend API Key
echo "🔑 Resend API Key (https://resend.com/api-keys)"
read -p "RESEND_API_KEY: " RESEND_API_KEY

if [ -z "$RESEND_API_KEY" ]; then
  echo "⚠️  Warning: RESEND_API_KEY не указан - email уведомления не будут работать"
  RESEND_API_KEY="<YOUR_RESEND_API_KEY>"
fi

echo ""

# S3 Configuration
echo "☁️  S3 Storage Configuration (Timeweb.cloud)"
echo ""
read -p "S3 Bucket name: " S3_BUCKET

if [ -z "$S3_BUCKET" ]; then
  echo "⚠️  Warning: S3_BUCKET не указан - файлы не будут сохраняться"
  S3_BUCKET="<YOUR_S3_BUCKET>"
fi

read -p "S3 Access Key ID: " S3_ACCESS_KEY_ID
if [ -z "$S3_ACCESS_KEY_ID" ]; then
  S3_ACCESS_KEY_ID="<YOUR_S3_ACCESS_KEY>"
fi

read -p "S3 Secret Access Key: " S3_SECRET_ACCESS_KEY
if [ -z "$S3_SECRET_ACCESS_KEY" ]; then
  S3_SECRET_ACCESS_KEY="<YOUR_S3_SECRET_KEY>"
fi

echo ""

# First admin configuration
echo "👤 First Admin User"
echo ""
read -p "Admin email [j0hnni3@id4.tech]: " FIRST_ADMIN_EMAIL
FIRST_ADMIN_EMAIL=${FIRST_ADMIN_EMAIL:-j0hnni3@id4.tech}

echo ""

echo "======================================================================"
echo "🔒 Step 4/4: Generating Secure Secrets"
echo "======================================================================"
echo ""

# Generate secrets
echo "📝 Generating random secrets..."
JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')
POSTGRES_PASSWORD=$(openssl rand -base64 32 | tr -d '\n')
DASHBOARD_PASSWORD=$(openssl rand -base64 24 | tr -d '\n')
FIRST_ADMIN_PASSWORD=$(openssl rand -base64 16 | tr -d '\n')
POSTGRES_TENANT_ID=$(uuidgen | tr '[:upper:]' '[:lower:]')

echo "🔑 Generating JWT tokens..."

# Generate JWT tokens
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

ANON_KEY=$(python3 -c "
import hmac, hashlib, base64, json
secret = '${JWT_SECRET}'
payload = ${ANON_PAYLOAD}
header = base64.urlsafe_b64encode(json.dumps({'alg': 'HS256', 'typ': 'JWT'}).encode()).decode().rstrip('=')
payload_encoded = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip('=')
message = f'{header}.{payload_encoded}'
signature = base64.urlsafe_b64encode(hmac.new(secret.encode(), message.encode(), hashlib.sha256).digest()).decode().rstrip('=')
print(f'{header}.{payload_encoded}.{signature}')
" 2>/dev/null)

SERVICE_ROLE_KEY=$(python3 -c "
import hmac, hashlib, base64, json
secret = '${JWT_SECRET}'
payload = ${SERVICE_PAYLOAD}
header = base64.urlsafe_b64encode(json.dumps({'alg': 'HS256', 'typ': 'JWT'}).encode()).decode().rstrip('=')
payload_encoded = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip('=')
message = f'{header}.{payload_encoded}'
signature = base64.urlsafe_b64encode(hmac.new(secret.encode(), message.encode(), hashlib.sha256).digest()).decode().rstrip('=')
print(f'{header}.{payload_encoded}.{signature}')
" 2>/dev/null)

if [ -z "$ANON_KEY" ] || [ -z "$SERVICE_ROLE_KEY" ]; then
  echo "❌ Failed to generate JWT tokens"
  echo "Please install python3 and try again"
  exit 1
fi

echo "✅ All secrets generated"
echo ""

echo "======================================================================"
echo "💾 Creating .env file"
echo "======================================================================"
echo ""

# Create .env file
cat > .env <<EOF
# ============================================================================
# China Student Portal - Environment Configuration
# Generated: $(date)
# Environment: ${NODE_ENV}
# ============================================================================

# === ENVIRONMENT ===
NODE_ENV=${NODE_ENV}

# === DOMAINS ===
APP_HOSTNAME=${APP_HOSTNAME}
SUPABASE_HOSTNAME=${SUPABASE_HOSTNAME}
GRAFANA_HOSTNAME=${GRAFANA_HOSTNAME}
POSTGRESUS_HOSTNAME=backup.${BASE_DOMAIN}

# === LET'S ENCRYPT SSL ===
LETSENCRYPT_EMAIL=${LETSENCRYPT_EMAIL}

# === SUPABASE SECRETS ===
JWT_SECRET=${JWT_SECRET}
ANON_KEY=${ANON_KEY}
SERVICE_ROLE_KEY=${SERVICE_ROLE_KEY}

# === DATABASE ===
POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
POSTGRES_TENANT_ID=${POSTGRES_TENANT_ID}
SUPABASE_DB_URL=postgresql://postgres.\${POSTGRES_TENANT_ID}:\${POSTGRES_PASSWORD}@127.0.0.1:5432/postgres

# === SUPABASE STUDIO DASHBOARD ===
DASHBOARD_USERNAME=admin
DASHBOARD_PASSWORD=${DASHBOARD_PASSWORD}

# === FIRST ADMIN USER ===
FIRST_ADMIN_EMAIL=${FIRST_ADMIN_EMAIL}
FIRST_ADMIN_PASSWORD=${FIRST_ADMIN_PASSWORD}

# === FRONTEND (Vite) ===
VITE_SUPABASE_URL=https://\${SUPABASE_HOSTNAME}
VITE_SUPABASE_ANON_KEY=\${ANON_KEY}

# === EMAIL SERVICE (Resend) ===
RESEND_API_KEY=${RESEND_API_KEY}
EMAIL_FROM=${EMAIL_FROM}

# === S3 STORAGE (Timeweb.cloud) ===
S3_PROTOCOL=https
S3_ENDPOINT=s3.twcstorage.ru
S3_REGION=ru-1
S3_BUCKET=${S3_BUCKET}
S3_ACCESS_KEY_ID=${S3_ACCESS_KEY_ID}
S3_SECRET_ACCESS_KEY=${S3_SECRET_ACCESS_KEY}

# === APPLICATION URLs (for Edge Functions) ===
APP_URL=https://\${APP_HOSTNAME}
SUPABASE_URL=https://\${SUPABASE_HOSTNAME}
SUPABASE_SERVICE_ROLE_KEY=\${SERVICE_ROLE_KEY}
EOF

echo "✅ Root .env file created successfully"
echo ""

echo "======================================================================"
echo "💾 Creating deployment/supabase/.env file"
echo "======================================================================"
echo ""

# Create Supabase .env file
cat > deployment/supabase/.env <<EOF
############
# Secrets
# Generated: $(date)
############

POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
JWT_SECRET=${JWT_SECRET}
ANON_KEY=${ANON_KEY}
SERVICE_ROLE_KEY=${SERVICE_ROLE_KEY}
DASHBOARD_USERNAME=admin
DASHBOARD_PASSWORD=${DASHBOARD_PASSWORD}
SECRET_KEY_BASE=$(openssl rand -base64 64 | tr -d '\n')
VAULT_ENC_KEY=$(openssl rand -base64 32 | tr -d '\n')
PG_META_CRYPTO_KEY=$(openssl rand -base64 32 | tr -d '\n')

############
# Database
############

POSTGRES_HOST=db
POSTGRES_DB=postgres
POSTGRES_PORT=5432

############
# Supavisor -- Database pooler
############

POOLER_PROXY_PORT_TRANSACTION=6543
POOLER_DEFAULT_POOL_SIZE=20
POOLER_MAX_CLIENT_CONN=100
POOLER_TENANT_ID=${POSTGRES_TENANT_ID}
POOLER_DB_POOL_SIZE=5

############
# API Proxy - Kong
############

KONG_HTTP_PORT=8000
KONG_HTTPS_PORT=8443

############
# API - PostgREST
############

PGRST_DB_SCHEMAS=public,storage,graphql_public

############
# Auth - GoTrue
############

SITE_URL=https://${APP_HOSTNAME}
ADDITIONAL_REDIRECT_URLS=
JWT_EXPIRY=3600
DISABLE_SIGNUP=false
API_EXTERNAL_URL=http://localhost:8000

## Mailer Config
MAILER_URLPATHS_CONFIRMATION="/auth/v1/verify"
MAILER_URLPATHS_INVITE="/auth/v1/verify"
MAILER_URLPATHS_RECOVERY="/auth/v1/verify"
MAILER_URLPATHS_EMAIL_CHANGE="/auth/v1/verify"

## Email auth
ENABLE_EMAIL_SIGNUP=true
ENABLE_EMAIL_AUTOCONFIRM=false
SMTP_ADMIN_EMAIL=${LETSENCRYPT_EMAIL}
SMTP_HOST=supabase-mail
SMTP_PORT=2500
SMTP_USER=fake_mail_user
SMTP_PASS=fake_mail_password
SMTP_SENDER_NAME=fake_sender
ENABLE_ANONYMOUS_USERS=false

## Phone auth
ENABLE_PHONE_SIGNUP=false
ENABLE_PHONE_AUTOCONFIRM=false

############
# Studio - Dashboard
############

STUDIO_DEFAULT_ORGANIZATION=China Student Portal
STUDIO_DEFAULT_PROJECT=${NODE_ENV}

SUPABASE_PUBLIC_URL=http://localhost:8000

# Enable webp support
IMGPROXY_ENABLE_WEBP_DETECTION=true

OPENAI_API_KEY=

############
# Functions
############

FUNCTIONS_VERIFY_JWT=false

############
# Logs - Analytics
############

LOGFLARE_PUBLIC_ACCESS_TOKEN=$(openssl rand -base64 32 | tr -d '\n')
LOGFLARE_PRIVATE_ACCESS_TOKEN=$(openssl rand -base64 32 | tr -d '\n')

# Docker socket location
DOCKER_SOCKET_LOCATION=/var/run/docker.sock

# Google Cloud (not used)
GOOGLE_PROJECT_ID=
GOOGLE_PROJECT_NUMBER=

############
# S3 Storage Backend (Timeweb.cloud)
############

STORAGE_S3_BUCKET=${S3_BUCKET}
STORAGE_S3_ENDPOINT=https://s3.twcstorage.ru
STORAGE_S3_REGION=ru-1
STORAGE_S3_FORCE_PATH_STYLE=true
AWS_ACCESS_KEY_ID=${S3_ACCESS_KEY_ID}
AWS_SECRET_ACCESS_KEY=${S3_SECRET_ACCESS_KEY}

############
# Edge Functions Environment
############

APP_URL=https://${APP_HOSTNAME}
EMAIL_FROM=${EMAIL_FROM}
RESEND_API_KEY=${RESEND_API_KEY}
EOF

echo "✅ Supabase .env file created successfully"
echo ""

echo "======================================================================"
echo "🔗 Creating symlink deployment/.env -> ../.env"
echo "======================================================================"
echo ""

# Remove existing symlink if present
if [ -L "deployment/.env" ]; then
  rm deployment/.env
fi

# Create symlink
ln -s ../.env deployment/.env
echo "✅ Symlink created: deployment/.env -> ../.env"
echo ""

echo "======================================================================"
echo "🎉 Setup Complete!"
echo "======================================================================"
echo ""
echo "📋 Configuration Summary:"
echo ""
echo "Environment:       $NODE_ENV"
echo "App URL:           https://$APP_HOSTNAME"
echo "API URL:           https://$SUPABASE_HOSTNAME"
echo ""
echo "Admin Email:       $FIRST_ADMIN_EMAIL"
echo "Admin Password:    $FIRST_ADMIN_PASSWORD"
echo ""
echo "Supabase Studio:   http://localhost:3000"
echo "Studio Login:      admin / $DASHBOARD_PASSWORD"
echo ""
echo "📁 Created files:"
echo "   ✓ .env (root directory)"
echo "   ✓ deployment/supabase/.env (Supabase containers)"
echo "   ✓ deployment/.env -> ../.env (symlink)"
echo ""
echo "======================================================================"
echo ""
echo "⚠️  IMPORTANT: Save admin password securely!"
echo ""
echo "📝 Next steps:"
echo "   1. Configure DNS records (A records → server IP):"
echo "      - $APP_HOSTNAME"
echo "      - $SUPABASE_HOSTNAME"
echo ""
echo "   2. Deploy services with docker compose:"
echo "      cd deployment/supabase && docker compose up -d  # Start Supabase"
echo "      cd deployment && docker compose up -d           # Start app, caddy, monitoring"
echo ""
echo "   3. Apply database migrations:"
echo "      source .env && supabase db push --db-url \"\$SUPABASE_DB_URL\""
echo ""
echo "   4. Create first admin user (wait 30s after Supabase starts):"
echo "      bash scripts/create-first-admin.sh"
echo ""
echo "💡 To save credentials:"
echo "   echo 'Admin: $FIRST_ADMIN_EMAIL / $FIRST_ADMIN_PASSWORD' > credentials.txt"
echo "   echo 'Studio: admin / $DASHBOARD_PASSWORD' >> credentials.txt"
echo ""
