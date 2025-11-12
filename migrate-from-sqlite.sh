#!/usr/bin/env bash
set -e
if [ -z "$DATABASE_URL" ]; then
  echo "Please set DATABASE_URL env var first."
  exit 1
fi
if [ ! -f data.sqlite ]; then
  echo "data.sqlite not found in current directory."
  exit 1
fi
echo "Exporting cupcakes..."
sqlite3 data.sqlite <<'SQL'
.headers on
.mode csv
.output cupcakes.csv
SELECT id,name,description,price,image FROM cupcakes;
.output orders.csv
SELECT id,customer_name,street,number,phone,items,status,created_at FROM orders;
.output stdout
SQL
echo "Importing to Postgres..."
psql "$DATABASE_URL" -c "\copy cupcakes(id,name,description,price,image) FROM 'cupcakes.csv' CSV HEADER"
psql "$DATABASE_URL" -c "\copy orders(id,customer_name,street,number,phone,items,status,created_at) FROM 'orders.csv' CSV HEADER"
echo "Done."
