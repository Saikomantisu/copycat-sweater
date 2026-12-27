#!/bin/sh
# Puts the committed code on Gary's Sprite. His sweater lives in /home/sprite/data and is only copied there the first time.
set -eu
cd "$(dirname "$0")"
ORG=${ORG:-personal} SPRITE=${SPRITE:-gary}
# deploy.env stays out of git. It holds the addresses of three Sprite connectors, which add the logins:
# GITHUB_API can call only /search/repositories, MODEL_API only one model on Google's free tier, VOICE_API only Deepgram's voice.
. ./deploy.env
: "${GITHUB_API:?}" "${MODEL_API:?}" "${VOICE_API:?}"
git archive HEAD | fly sprites exec -o "$ORG" -s "$SPRITE" --timeout 5m -- bash -lc '
  set -euo pipefail
  new=~/app-$(date +%Y%m%d-%H%M%S)
  mkdir "$new" && tar -x -C "$new"
  cd "$new" && npm ci --omit=dev --silent </dev/null
  [ -e ~/data ] || cp -R data ~/data
  [ -L ~/app ] || [ ! -e ~/app ] || mv ~/app ~/app-first
  ln -sfn "$new" ~/app # older versions stay beside it, to roll back to'
fly sprites services register -o "$ORG" -s "$SPRITE" http --port 8080 --cwd /home/sprite/app \
  --env PORT=8080 --env HOST=0.0.0.0 --env DATA_DIR=/home/sprite/data --env GITHUB_API="$GITHUB_API" --env MODEL_API="$MODEL_API" --env VOICE_API="$VOICE_API" \
  -- bash -lc 'exec node server.ts'
fly sprites services restart -o "$ORG" -s "$SPRITE" http
