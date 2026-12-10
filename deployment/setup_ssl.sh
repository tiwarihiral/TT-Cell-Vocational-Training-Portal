#!/bin/bash
# Script to configure Nginx and Let's Encrypt SSL/TLS (Certbot) on Ubuntu/Debian
# Run as root or with sudo.

set -e

# Configuration
DOMAIN="yourdomain.com"
EMAIL="admin@yourdomain.com"
NGINX_CONF_PATH="/etc/nginx/sites-available/ttc-portal"

echo "=== TTC Vocational Training Portal: HTTPS SSL Setup ==="

# 1. Check if running as root
if [ "$EUID" -ne 0 ]; then
  echo "[!] Please run as root (sudo)."
  exit 1
fi

# 2. Ask user for domain name if they want to override
read -p "Enter your domain name (default: $DOMAIN): " USER_DOMAIN
DOMAIN=${USER_DOMAIN:-$DOMAIN}

read -p "Enter admin email for Let's Encrypt notifications (default: $EMAIL): " USER_EMAIL
EMAIL=${USER_EMAIL:-$EMAIL}

echo "[*] Using domain: $DOMAIN"
echo "[*] Using email: $EMAIL"

# 3. Install Nginx and Certbot if not installed
echo "[*] Installing Nginx and Certbot dependencies..."
apt update
apt install -y nginx certbot python3-certbot-nginx curl

# 4. Copy Nginx configuration from deployment directory
if [ -f "deployment/nginx.conf" ]; then
  echo "[*] Found deployment/nginx.conf. Copying to Nginx sites-available..."
  cp deployment/nginx.conf $NGINX_CONF_PATH
  
  # Replace placeholders with the actual domain name
  sed -i "s/yourdomain.com/$DOMAIN/g" $NGINX_CONF_PATH
else
  echo "[!] deployment/nginx.conf not found. Make sure you run this script from the project root."
  exit 1
fi

# 5. Enable the Nginx site configuration
echo "[*] Enabling Nginx configuration site..."
if [ -f "/etc/nginx/sites-enabled/default" ]; then
  echo "[*] Removing default Nginx site configuration to avoid conflicts..."
  rm -f /etc/nginx/sites-enabled/default
fi

ln -sf $NGINX_CONF_PATH /etc/nginx/sites-enabled/

# 6. Test Nginx Configuration
echo "[*] Testing Nginx configuration..."
nginx -t

# 7. Start/Reload Nginx
echo "[*] Reloading Nginx service..."
systemctl reload nginx

# 8. Obtain Let's Encrypt SSL certificate
echo "[*] Running Certbot to generate and install SSL certificates..."
# --nginx plugin automatically modifies Nginx conf to point to new cert paths
# --non-interactive runs without prompting
# --agree-tos agrees to terms of service
certbot --nginx \
  -d $DOMAIN \
  -d www.$DOMAIN \
  --non-interactive \
  --agree-tos \
  --email $EMAIL \
  --redirect

# 9. Verify Auto-Renewal
echo "[*] Verifying Certbot auto-renewal task..."
certbot renew --dry-run

echo "[+] Success! HTTPS/SSL has been configured and enabled for $DOMAIN."
echo "[+] Certbot has set up automatic cron renewal checks."
