#!/bin/bash
# ============================================================
# OKAMI Vulnerable CRM Lab - Start Script
# ============================================================
# WARNING: This application contains intentional vulnerabilities
# for cybersecurity training and practice purposes only.
# DO NOT DEPLOY TO PRODUCTION ENVIRONMENTS.
# ============================================================

set -e

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"

echo "========================================================"
echo "  OKAMI Vulnerable CRM Lab - Starting..."
echo "========================================================"
echo ""

# Check if Docker is available
if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
    echo "[INFO] Docker and Docker Compose detected."
    echo "[INFO] Starting complete lab with Docker Compose..."
    echo ""
    
    cd "$PROJECT_DIR"
    
    # Build and start all services
    docker-compose up -d --build
    
    echo ""
    echo "========================================================"
    echo "  OKAMI Vulnerable CRM Lab - Started Successfully!"
    echo "========================================================"
    echo ""
    echo "Access Points:"
    echo "  CRM API:         http://localhost:3001/api/v1/health"
    echo "  Bug Catalog:     http://localhost:3001/api/v1/bug-catalog"
    echo "  Public Catalog:  http://localhost:3001/api/v1/public/catalog"
    echo "  MySQL:           127.0.0.1:3306 (user okami)"
    echo "  Nginx Proxy:     http://localhost:80"
    echo ""
    echo "Credentials:"
    echo "  Admin:   admin@okami.ai / admin123"
    echo "  Student: student@okami.ai / student123"
    echo ""
    echo "Logs:"
    echo "  docker-compose logs -f okami-backend"
    echo ""
    echo "Stop:"
    echo "  docker-compose down"
    echo "========================================================"
else
    echo "[INFO] Docker not found. Starting Node.js server directly..."
    echo ""
    
    cd "$BACKEND_DIR"
    
    # Check if node_modules exists
    if [ ! -d "node_modules" ]; then
        echo "[INFO] Installing dependencies..."
        npm install
    fi
    
    # Start the server
    echo "[INFO] Starting the MySQL database (private MariaDB on 127.0.0.1:3307)..."
    [ -n "$SKIP_DB_START" ] || "$PROJECT_DIR/db/start-db.sh"
    echo "[INFO] Starting OKAMI Backend on port 3001..."
    node server.js
fi
