# Local development

Use Node.js 22.13 or later within Node 22. Install the exact dependency tree with `npm ci`. Start with `npm start` or use `npm run dev` for reloads. The default listener is `127.0.0.1:4173`. The app uses locally generated SQLite files under `data/`. Tests use in-memory or temporary fixtures. Keep runtime files outside commits.

To exercise the moderator interface, copy `.env.example` to `.env` and set `POSTLOGIC_MODERATOR_PASSWORD` to a new local password of at least 16 characters. Sign in as `moderator` at `/moderation` or `/moderation/contributions`. Use synthetic names, contact details and submissions. Keep the optional provider variables unset for default local mode.

The demo needs no database setup before the first run. Store modules initialize and upgrade their schemas when opening a local database. The Radar schema is in [schema.sql](../lib/radar/schema.sql). When making a migration, test a new database and an upgrade from the previous schema. Use a disposable copy for testing restores.

`npm run build` validates the sample catalogue and assets. `npm run smoke` opens real HTTP routes with in-memory stores and asserts the moderation boundary. The release includes the web runtime and local fixtures. It does not ship a deploy script or an external provider worker schedule.
