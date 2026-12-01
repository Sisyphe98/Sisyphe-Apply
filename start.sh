#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo "[Sisyphe Apply] Installing dependencies..."
npm install --no-audit --no-fund

echo "[Sisyphe Apply] Building frontend..."
npm run build

echo "[Sisyphe Apply] Starting server at http://localhost:3000"
npm start
