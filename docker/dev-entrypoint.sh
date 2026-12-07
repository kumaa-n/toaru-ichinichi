#!/bin/sh
set -e

if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
    npm ci
fi

mkdir -p storage
go run . migrate

exec "$@"
