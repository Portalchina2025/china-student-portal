#!/bin/bash

# Generate random passwords
POSTGRES_PASSWORD=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-32)
JWT_SECRET=$(openssl rand -base64 64 | tr -d "\n")
SECRET_KEY_BASE=$(openssl rand -base64 64 | tr -d "\n")
VAULT_ENC_KEY=$(openssl rand -base64 32 | tr -d "=+/\n" | cut -c1-32)
PG_META_CRYPTO_KEY=$(openssl rand -base64 32 | tr -d "\n")
DASHBOARD_PASSWORD=$(openssl rand -base64 24 | tr -d "=+/" | cut -c1-24)

# Generate JWT tokens
create_jwt() {
    local role=$1
    local jwt_secret=$2
    local now=$(date +%s)
    local exp=$((now + 315360000))
    
    local header='{"alg":"HS256","typ":"JWT"}'
    local payload="{\"role\":\"$role\",\"iss\":\"supabase\",\"iat\":$now,\"exp\":$exp}"
    
    local b64_header=$(echo -n "$header" | base64 -w 0 | tr '/+' '_-' | tr -d '=')
    local b64_payload=$(echo -n "$payload" | base64 -w 0 | tr '/+' '_-' | tr -d '=')
    
    local signature_input="$b64_header.$b64_payload"
    local signature=$(echo -n "$signature_input" | openssl dgst -sha256 -hmac "$jwt_secret" -binary | base64 -w 0 | tr '/+' '_-' | tr -d '=')
    
    echo "$b64_header.$b64_payload.$signature"
}

ANON_KEY=$(create_jwt "anon" "$JWT_SECRET")
SERVICE_ROLE_KEY=$(create_jwt "service_role" "$JWT_SECRET")

echo "POSTGRES_PASSWORD=$POSTGRES_PASSWORD"
echo "JWT_SECRET=$JWT_SECRET"
echo "ANON_KEY=$ANON_KEY"
echo "SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY"
echo "SECRET_KEY_BASE=$SECRET_KEY_BASE"
echo "VAULT_ENC_KEY=$VAULT_ENC_KEY"
echo "PG_META_CRYPTO_KEY=$PG_META_CRYPTO_KEY"
echo "DASHBOARD_PASSWORD=$DASHBOARD_PASSWORD"
