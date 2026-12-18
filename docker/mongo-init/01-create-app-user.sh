#!/usr/bin/env bash
set -Eeuo pipefail

: "${MONGO_INITDB_ROOT_USERNAME:?MongoDB root username is required}"
: "${MONGO_INITDB_ROOT_PASSWORD:?MongoDB root password is required}"
: "${MONGO_APP_USERNAME:?Application username is required}"
: "${MONGO_APP_PASSWORD:?Application password is required}"

if [[ ! "$MONGO_APP_USERNAME" =~ ^[A-Za-z0-9_]+$ ]]; then
  echo 'MONGO_APP_USERNAME may contain only letters, numbers, and underscores.' >&2
  exit 1
fi
if [[ ! "$MONGO_APP_PASSWORD" =~ ^[A-Fa-f0-9]{32,128}$ ]]; then
  echo 'MONGO_APP_PASSWORD must be 32 to 128 hexadecimal characters.' >&2
  exit 1
fi

mongosh --quiet --host 127.0.0.1 \
  --username "$MONGO_INITDB_ROOT_USERNAME" \
  --password "$MONGO_INITDB_ROOT_PASSWORD" \
  --authenticationDatabase admin \
  --eval "db.getSiblingDB('postmortem_hub').createUser({user: '$MONGO_APP_USERNAME', pwd: '$MONGO_APP_PASSWORD', roles: [{role: 'readWrite', db: 'postmortem_hub'}]})"
