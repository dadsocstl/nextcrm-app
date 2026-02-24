#!/bin/bash
# prisma generate only reads the schema file to generate the TypeScript client.
# It does NOT connect to the database, so we can use a placeholder URL.
export DATABASE_URL="${DATABASE_URL:-postgresql://placeholder:placeholder@localhost:5432/placeholder}"
export DIRECT_URL="${DIRECT_URL:-postgresql://placeholder:placeholder@localhost:5432/placeholder}"
npx prisma generate
