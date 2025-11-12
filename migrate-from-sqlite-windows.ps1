\
if (-not $env:DATABASE_URL) { Write-Error "Please set $env:DATABASE_URL first"; exit 1 }
if (-not (Test-Path .\data.sqlite)) { Write-Error "data.sqlite not found"; exit 1 }
sqlite3 data.sqlite ".headers on" ".mode csv" ".output cupcakes.csv" "SELECT id,name,description,price,image FROM cupcakes;" ".output orders.csv" "SELECT id,customer_name,street,number,phone,items,status,created_at FROM orders;" ".output stdout"
psql $env:DATABASE_URL -c "\copy cupcakes(id,name,description,price,image) FROM 'cupcakes.csv' CSV HEADER"
psql $env:DATABASE_URL -c "\copy orders(id,customer_name,street,number,phone,items,status,created_at) FROM 'orders.csv' CSV HEADER"
Write-Host "Done."
