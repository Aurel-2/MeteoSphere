#!/bin/bash

set -e

APP_DIR="/opt/meteosphere"

echo "Pull latest code"
cd $APP_DIR
git pull origin main

echo "Rebuild containers"
docker compose down
docker compose up -d --build

echo "Deploy finished"