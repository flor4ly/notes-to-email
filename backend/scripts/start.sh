#!/bin/sh
set -e

echo "Pushing Prisma schema with retries..."
for i in $(seq 1 20); do
  if npx prisma db push; then
    echo "Schema pushed."
    break
  fi
  echo "DB not ready yet... retry $i"
  sleep 2
done

echo "Starting server..."
node dist/index.js


