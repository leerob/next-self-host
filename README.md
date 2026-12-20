# Self-host Next.js on Ubuntu

Fork this example to run a single Next.js server, PostgreSQL, and a scheduled cleanup job with Docker Compose. Nginx terminates HTTPS and forwards streaming responses. The [original video walkthrough](https://www.youtube.com/watch?v=sIVL4JMqRfc) explains the architecture. Use the commands below for this version.

## Try it locally

Use a current Docker Engine with the Compose plugin (Compose 2.24 or newer), Bash, and OpenSSL. From your checkout run

```bash
./scripts/init-env.sh
docker compose up --build -d --wait
```

Open [localhost:3000](http://localhost:3000). The installer creates a private `.env` once. PostgreSQL stays on the Compose network. The one-shot `migrate` service creates the schema and grants the web role access to the todos table and sequence. A successful exit from that container is expected.

| Try this | Look here |
| --- | --- |
| Reload `/` to change Pokémon without fetching the whole catalog each time. | [Cached catalog](app/pokemon.ts) and [request-time selection](app/page.tsx) |
| Watch five independent Suspense boundaries fill in. | [Streaming](app/streaming/page.tsx) and [Nginx](deploy/https.conf) |
| Visit `/isr` twice, wait ten seconds, then reload. A stale response can trigger background regeneration. Revalidate refreshes the selection immediately. | [Cache lifetime and tags](app/isr/page.tsx) |
| Add a todo, delete it, and follow Older to see previous pages when there are over 50 items. | [Drizzle query](app/db/page.tsx) and [Server Actions](app/db/actions.ts) |
| Set a cookie named `protected` to `1` in browser developer tools, then visit `/protected`. | [Proxy](proxy.ts) and [client component](app/protected/page.tsx) |
| Inspect the image request to see the optimized width and format. | [Image settings](next.config.ts) and [optional loader](image-loader.ts) |

**This is a shared demo.** Anyone can add and delete todos. The cleanup worker clears them at ten-minute intervals. The cookie is intentionally editable. If your fork holds private data, add authentication and enforce ownership in every read and mutation. Remove the cleanup worker and route before storing persistent user data.

### Try runtime and build-time variables

Change `DEMO_PUBLIC_KEY` in `.env` and run `docker compose up -d --no-build web`. The homepage renders the new value at request time. Change `NEXT_PUBLIC_SAFE_KEY` and rebuild with `docker compose up -d --build web` to change the browser bundle. Both values are public by design. Use fake values only.

The [startup hook](instrumentation.ts) checks `CRON_SECRET` without printing it. The cleanup route requires a bearer token of at least 32 characters, and the public Nginx configuration blocks that path. Keep the generated credentials out of Git. The Docker build uses an allowlist and receives only the public build argument.

### Custom cache storage

The demo uses Next.js defaults on one server. If you want to change where cached data lives, choose the option that matches the code you want to cache.

| Option in [next.config.ts](next.config.ts) | What it controls |
| --- | --- |
| [`cacheHandlers.default`](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers) | Functions and components using `'use cache'`, including the catalog and the featured Pokémon on `/isr`. |
| `cacheHandlers.remote` | Functions marked `'use cache: remote'`. To try shared storage just for the catalog, configure this handler and change the directive in [getCatalog](app/pokemon.ts). |
| [`cacheHandler`](https://nextjs.org/docs/app/guides/self-hosting#configuring-caching) | The incremental cache for ISR route output and cached fetches. A custom handler here leaves the two `'use cache'` entries above on their own backend. |

The plural option takes a map of modules. Each module exports a handler object that implements the `CacheHandler` type from `next/cache`. The singular option takes the path to a class with a different interface. The file-based example from the original tutorial used the singular option.

To use your own implementation, add its module, enable the corresponding example in [next.config.ts](next.config.ts), and include the module in [.dockerignore](.dockerignore) with an allowlist rule such as `!use-cache-handler.mjs`. Rebuild the image. For multiple servers, test that pressing **Revalidate** on one instance invalidates the featured selection on the others. The remote directive alone does not provide shared storage.

## Deploy your fork

Start with a dedicated Ubuntu 24.04 LTS server, a DNS A record pointing to it, and ports 80 and 443 open. If you have an AAAA record, it must reach this server too. Install Git if needed. Clone **your fork** on the server, review the scripts and run them from the checkout.

```bash
git clone https://github.com/YOUR-USER/next-self-host.git
cd next-self-host
sudo ./deploy.sh app.example.com you@example.com
```

The script installs Docker from its signed Ubuntu repository when Docker is absent. If you already have Docker, install its Compose and Buildx plugins first. It builds the checked-out code, waits for the database, migrations and app readiness, then configures Nginx and requests a certificate. Certbot uses a webroot and a systemd timer. Repeating the command preserves credentials and keeps an existing HTTPS site serving during renewal.

Use a stable directory name because Compose uses it to identify the data volume. Keep the checkout writable only by trusted deployers. If a small host runs out of memory during the build, use a larger builder or configure swap separately.

### Updates and recovery

Back up the database before updates. Keep the backup outside the repository.

```bash
umask 077
sudo docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > "../todos-$(date +%Y%m%d-%H%M%S).dump"
git fetch origin
git log --oneline HEAD..@{upstream}
git diff HEAD..@{upstream}
git merge --ff-only @{upstream}
sudo ./update.sh
```

The update script builds before replacing containers. Expect a short interruption while the single web instance restarts. For changes to Nginx or host setup, rerun `deploy.sh` with the same domain and email. If an update fails, check `sudo docker compose logs --tail=100 web migrate db cron`. To roll back code, check out the previous reviewed commit and run the update script again if the schema is compatible. Rolling back code does not undo database migrations.

**Upgrading an earlier installation** requires checking the database first. The previous example used `postgres:latest`. Check the running version with `docker compose exec db postgres --version` before replacing the old checkout. This example uses PostgreSQL 17 with a volume at `/var/lib/postgresql/data`. Never attach a different major version's data directory. Match the existing image and volume layout or restore a tested logical backup into a new compatible instance. Preserve the original project name, database name, user and password. Add independent `APP_DB_PASSWORD` and `CRON_SECRET` values using `openssl rand -hex 32` twice. The new role name `todo_app` is reserved for this app. Review old Nginx sites and root renewal cron entries for conflicts before enabling the new site. Rotate any real credentials previously shown on the homepage or sent to the demo API.

## Develop without Docker

Use Node.js 24+, Bun 1.5 and a disposable PostgreSQL database. In a fresh checkout, set `DATABASE_URL` in `.env` to a database you own. Leave `APP_DB_PASSWORD` unset for this mode. The app uses the same account as the migration command. The Compose setup separates these accounts.

```bash
bun install --frozen-lockfile
bun run db:migrate
bun run dev
```

Run `bun run db:generate` after editing [the schema](app/db/schema.ts). Commit the generated migrations. Use `bun run db:studio` with a local database or a private tunnel. The cleanup worker runs only under Compose.

## Check the result

```bash
bun run test
bun audit
bun run build
bun run start
```

In another terminal, with the local production server running against a test database, run

```bash
node scripts/smoke.mjs 3000
node scripts/bench.mjs 3000 /db 50
```

The smoke check adds and removes a temporary todo and refreshes ISR. The benchmark makes three warmup requests and reports median, p95 and average uncompressed body size. See [Next.js self-hosting](https://nextjs.org/docs/app/guides/self-hosting) and [Cache Components](https://nextjs.org/docs/app/getting-started/caching) before scaling beyond one instance. The default cache and invalidations are local to a server.
