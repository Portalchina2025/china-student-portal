#!/bin/bash

##############################################################################
# China Student Portal - System Setup Script
# Обновляет систему и устанавливает все необходимые зависимости
##############################################################################

set -e  # Exit on error

echo "======================================================================"
echo "🚀 China Student Portal - System Setup"
echo "======================================================================"
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then
  echo "❌ Please run as root (use sudo)"
  exit 1
fi

echo "📦 Step 1/5: Updating system packages..."
apt-get update -qq
apt-get upgrade -y -qq

echo ""
echo "🐳 Step 2/5: Installing Docker..."
if command -v docker &> /dev/null; then
  echo "   ✅ Docker already installed: $(docker --version)"
else
  curl -fsSL https://get.docker.com -o get-docker.sh
  sh get-docker.sh
  rm get-docker.sh
  systemctl enable docker
  systemctl start docker
  echo "   ✅ Docker installed: $(docker --version)"
fi

echo ""
echo "🐙 Step 3/5: Installing Docker Compose..."
if docker compose version &> /dev/null; then
  echo "   ✅ Docker Compose already installed: $(docker compose version)"
else
  apt-get install -y docker-compose-plugin
  echo "   ✅ Docker Compose installed: $(docker compose version)"
fi

echo ""
echo "🔧 Step 4/5: Installing additional tools..."
apt-get install -y \
  git \
  curl \
  wget \
  jq \
  postgresql-client \
  ufw \
  htop \
  nano \
  vim

echo ""
echo "🔥 Step 5/5: Configuring firewall..."
ufw --force enable
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP (for Let's Encrypt)
ufw allow 443/tcp   # HTTPS
echo "   ✅ Firewall configured (ports: 22, 80, 443)"

echo ""
echo "======================================================================"
echo "✅ System setup completed!"
echo "======================================================================"
echo ""
echo "📊 System Info:"
echo "   - Docker: $(docker --version | cut -d' ' -f3)"
echo "   - Docker Compose: $(docker compose version | cut -d' ' -f4)"
echo "   - PostgreSQL Client: $(psql --version | cut -d' ' -f3)"
echo "   - Git: $(git --version | cut -d' ' -f3)"
echo ""
echo "Next step: Run ./scripts/deploy-production.sh"
echo ""
