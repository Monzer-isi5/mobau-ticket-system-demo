#!/bin/sh
set -e

if [ ! -f /app/data/admins.json ]; then
  echo "[entrypoint] Seeding admin credentials (admin / admin123)..."
  node /app/scripts/seed-admin.js
fi

exec npm start
