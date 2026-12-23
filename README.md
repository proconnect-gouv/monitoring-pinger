# Pinger

This application pings the ProConnect team whenever an incident is received via Uptime Robot

## Run

### En dev

`npm run startDev`

Compile le code dans `dist`, puis le recompile à chaque modification (`tsc --watch`) et relance le serveur dès que `dist` change (`node --watch`).

### En prod

`npm run build && npm run start`

## Migrations

Générer une migration :
`npm run migration:generate --name=nom-de-la-migration`

Run une migration :
`npm run migration:run`
