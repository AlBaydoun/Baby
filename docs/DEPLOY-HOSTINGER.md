# Deploying to Hostinger

## Read this first: which Hostinger plan you need

This site is a **Next.js server application**. It needs a Node.js process running
continuously, a database, and a writable disk for uploaded media.

| Hostinger plan | Will it run this site? |
| --- | --- |
| Web Hosting (Premium / Business / Cloud) | **No.** These run PHP behind LiteSpeed. There is no way to keep a Node process alive on them. |
| **VPS Hosting** | **Yes.** Full Ubuntu with root access. This is the plan you need. |

If you are on a Web Hosting plan, you have two options:

1. **Upgrade to a VPS** and follow this guide. Hostinger's entry VPS is enough —
   this site is not resource-hungry.
2. **Keep the domain at Hostinger and host the app elsewhere.** You point the
   DNS at a platform built for Next.js and change nothing about the domain
   purchase. See [Option B](#option-b-keep-the-domain-host-the-app-elsewhere) at
   the end — for a small team this is genuinely less work to run, because
   nobody has to patch a server.

Hostinger changes its product names periodically. If your plan is not obviously
one of the two rows above, the question to ask their support is precise: *"Can I
run a long-lived Node.js 20 process and listen on a port on this plan?"* If the
answer is no, you need the VPS.

The rest of this guide assumes a **Hostinger VPS running Ubuntu 22.04 or 24.04**.

---

## What you will end up with

```
Internet → Nginx (ports 80/443, TLS)
             ├── /_next/static, /uploads   → served straight from disk
             └── everything else           → Next.js on 127.0.0.1:3000
                                                └── PostgreSQL (local)
```

PM2 keeps the Node process alive and restarts it after a reboot. Certbot issues
and renews the TLS certificate. Deploys are `git pull` + rebuild via one script.

Budget about an hour for the first run.

---

## Step 1 — Create the VPS

1. hPanel → **VPS** → buy or select your plan.
2. Operating system: **Ubuntu 24.04 LTS** (22.04 is fine too). Choose a plain
   OS image, not an application template.
3. Set the root password when prompted, and save it somewhere safe.
4. Note the VPS **IPv4 address** — you need it in the next step.

---

## Step 2 — Point the domain at the VPS

Do this early: DNS takes time to propagate, and the TLS certificate in step 8
cannot be issued until it has.

hPanel → **Domains → humansduty.com → DNS / Nameservers → DNS records**.

Delete any existing `A` record for `@` or `www` that points somewhere else, then
add:

| Type | Name | Points to | TTL |
| --- | --- | --- | --- |
| `A` | `@` | your VPS IPv4 | 3600 |
| `A` | `www` | your VPS IPv4 | 3600 |

Check it has taken effect (from your own computer, not the VPS):

```bash
dig +short humansduty.com
dig +short www.humansduty.com
```

Both must print your VPS IP. This can take from a few minutes to a few hours.
**Do not continue to step 8 until they do.**

---

## Step 3 — Connect and secure the server

```bash
ssh root@YOUR_VPS_IP
```

Update, and create a non-root user to run the site:

```bash
apt update && apt upgrade -y

adduser deploy                  # set a password when prompted
usermod -aG sudo deploy
```

Copy your SSH key across so you can log in as `deploy` without a password:

```bash
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy/
```

Turn on the firewall — allow only SSH and web traffic:

```bash
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
ufw status
```

> The database will listen only on localhost, so it needs no firewall rule. If
> `ufw status` shows port 5432 open to the world, close it.

---

## Step 4 — Install Node.js, PostgreSQL, Nginx and PM2

Still as root:

```bash
# Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# Everything else
apt install -y postgresql postgresql-contrib nginx git

# PM2, globally
npm install -g pm2

node --version    # expect v20.x or newer
```

---

## Step 5 — Create the database

```bash
sudo -u postgres psql
```

At the `postgres=#` prompt — **use your own password**, not this one:

```sql
CREATE DATABASE humansduty;
CREATE USER humansduty_app WITH ENCRYPTED PASSWORD 'PUT-A-LONG-RANDOM-PASSWORD-HERE';
GRANT ALL PRIVILEGES ON DATABASE humansduty TO humansduty_app;
\c humansduty
GRANT ALL ON SCHEMA public TO humansduty_app;
\q
```

Generate that password with `openssl rand -base64 24` and keep it — it goes into
`.env` in step 7.

---

## Step 6 — Get the code onto the server

```bash
mkdir -p /var/www /var/log/humansduty
chown -R deploy:deploy /var/www /var/log/humansduty

su - deploy
cd /var/www
git clone https://github.com/AlBaydoun/Baby.git humansduty
cd humansduty
git checkout claude/humans-duty-ngo-website-z1qwwj
```

> Once you merge the branch into `main`, use `main` here instead.

**Switch Prisma to PostgreSQL.** Open `prisma/schema.prisma` and change one
line — `sqlite` becomes `postgresql`:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Nothing else in the schema changes; it was written to avoid SQLite-only
constructs precisely so this is a one-line switch.

---

## Step 7 — Configure the environment

```bash
cd /var/www/humansduty
cp .env.example .env
nano .env
```

Set at least these. Everything else can keep its default for now:

```bash
DATABASE_URL="postgresql://humansduty_app:YOUR-DB-PASSWORD@localhost:5432/humansduty?schema=public"

SITE_URL="https://humansduty.com"
NEXT_PUBLIC_SITE_URL="https://humansduty.com"

AUTH_SECRET="paste-the-output-of-openssl-rand-base64-48"

NEXT_PUBLIC_ALLOW_INDEXING="true"

# Leave this false until step 8 finishes and HTTPS works.
ENFORCE_CANONICAL_HOST="false"

SEED_ADMIN_EMAIL="you@humansduty.com"
SEED_ADMIN_PASSWORD="a-strong-temporary-password"
SEED_ADMIN_NAME="Your Name"
```

Generate the secret on the server and paste it in:

```bash
openssl rand -base64 48
```

Lock the file down — it holds the database password and the session secret:

```bash
chmod 600 .env
```

Now install, create the tables, load the starter content, and build:

```bash
npm ci
npx prisma generate
npx prisma db push
npm run db:seed              # first deploy only — creates your admin account
npm run db:import-archive    # first deploy only — loads the association's photographs
npm run build
```

> **Why the second command matters.** The association's own photographs live in
> `content/archive/` in the repository, but the served WebP sizes under
> `public/uploads/` and the database rows that point at them are *not* committed
> — they are generated. `npm run db:import-archive` reads the originals,
> regenerates every size and blur placeholder, and creates the albums, the
> before/after comparisons and the two YouTube entries. Skip it and the gallery,
> the comparison sliders and the centre's project page come up empty.
>
> It is keyed on a SHA-256 of each file, so re-running it never re-processes or
> duplicates anything. It does re-apply the alt text and captions from
> `prisma/archive/manifest.ts`, so if you later edit those in the admin, don't
> re-run it — or make the edit in the manifest instead.

> **If the build is killed** with no error, the VPS ran out of memory. Add swap
> as root and build again:
> ```bash
> fallocate -l 2G /swapfile && chmod 600 /swapfile
> mkswap /swapfile && swapon /swapfile
> echo '/swapfile none swap sw 0 0' >> /etc/fstab
> ```

Start it under PM2 and make it survive reboots:

```bash
pm2 start deploy/ecosystem.config.js
pm2 save
pm2 startup            # prints a command — copy it, run it as root, once
```

Confirm the app itself is healthy before putting Nginx in front:

```bash
curl http://127.0.0.1:3000/api/health
```

You want `{"ok":true,...,"status":"healthy"...}`.

---

## Step 8 — Nginx and HTTPS

As root:

```bash
cp /var/www/humansduty/deploy/nginx.conf /etc/nginx/sites-available/humansduty
ln -sf /etc/nginx/sites-available/humansduty /etc/nginx/sites-enabled/humansduty
rm -f /etc/nginx/sites-enabled/default

nginx -t && systemctl reload nginx
```

Visit `http://humansduty.com` — the site should load over plain HTTP.

Now issue the certificate. **DNS from step 2 must be resolving first**:

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d humansduty.com -d www.humansduty.com
```

Choose the **redirect** option when it asks. Certbot edits the Nginx config,
adds the 443 block, and installs a renewal timer. Check renewal works:

```bash
certbot renew --dry-run
```

Visit `https://humansduty.com`. Once that loads with a valid padlock, turn on
the canonical-host redirect so `www` folds into the apex:

```bash
cd /var/www/humansduty
nano .env        # ENFORCE_CANONICAL_HOST="true"
pm2 reload humansduty --update-env
```

Verify:

```bash
curl -I https://www.humansduty.com        # expect 308 → https://humansduty.com
curl -I https://humansduty.com            # expect 200
```

---

## Step 9 — First sign-in

Go to `https://humansduty.com/admin/login` and sign in with the
`SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from your `.env`.

You will be sent straight to the account screen to set a real password — the
seeded account is flagged **must change password**.

Then, in the admin:

- **Settings → Contact details** — real addresses, phone numbers, office address
- **Settings → Social media** — your actual profiles, or clear the ones you
  don't have
- **Settings → Organisation** — the registration number and auditor are
  placeholders and must be replaced before launch
- Replace the seeded programmes, projects and articles with real content, and
  upload real photography

Finally, remove the seed credentials from `.env` so they are not lying around:

```bash
nano .env        # delete the SEED_ADMIN_* lines
```

---

## Deploying updates

After the first setup, every subsequent deploy is one command:

```bash
ssh deploy@YOUR_VPS_IP
cd /var/www/humansduty
./deploy/deploy.sh
```

It fetches the branch, installs dependencies, applies schema changes, rebuilds,
reloads PM2 and health-checks the result. Any failing step aborts the deploy and
leaves the previous version running.

---

## Backups

Nothing here is backed up by default. Two things matter: the database and the
uploaded media.

Create `/home/deploy/backup.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
STAMP=$(date +%F)
DEST=/home/deploy/backups
mkdir -p "$DEST"

pg_dump "$(grep '^DATABASE_URL=' /var/www/humansduty/.env | cut -d'"' -f2)" \
  | gzip > "$DEST/db-$STAMP.sql.gz"

tar czf "$DEST/uploads-$STAMP.tar.gz" -C /var/www/humansduty/public uploads

# Keep 30 days
find "$DEST" -type f -mtime +30 -delete
```

```bash
chmod +x /home/deploy/backup.sh
crontab -e
```

Add:

```
0 3 * * * /home/deploy/backup.sh >> /home/deploy/backup.log 2>&1
```

> A backup on the same server protects you from a bad deploy, not from losing
> the server. Copy the `backups` directory off the machine periodically —
> Hostinger's VPS snapshots, or `rsync` to another host.

---

## Troubleshooting

**502 Bad Gateway** — the app is not running.
```bash
pm2 status
pm2 logs humansduty --lines 50
```

**The site loads but every visitor is rate-limited together** — Nginx is not
forwarding the client IP. Check the `proxy_set_header X-Forwarded-For` lines
survived Certbot's edits to the config.

**Canonical URLs or the sitemap say `localhost`** — `SITE_URL` was missing from
`.env` when `npm run build` ran. Fix `.env`, then rebuild: `./deploy/deploy.sh`.

**Uploads fail with 413** — a file exceeded `client_max_body_size` in
`deploy/nginx.conf`. Raise it there and in `UPLOAD_MAX_BYTES` in `.env`.

**Certbot fails to issue** — DNS is not pointing at the VPS yet. Re-check
`dig +short humansduty.com` from your own machine.

**Locked out of the admin** — reset a password directly:
```bash
cd /var/www/humansduty
npx prisma studio      # then tunnel to it, or edit the user row via psql
```

---

## Option B — keep the domain, host the app elsewhere

If you are on Hostinger Web Hosting and would rather not run a server, you can
keep the domain exactly where it is and point it at a platform that runs
Next.js for you. There is no server to patch, no PM2, no Certbot.

1. Deploy the repository to **Vercel**, **Railway** or **Render**. All three
   build a Next.js app from a GitHub branch with no configuration.
2. Add a managed PostgreSQL database on the same platform and set `DATABASE_URL`
   to its connection string.
3. Set `SITE_URL`, `NEXT_PUBLIC_SITE_URL`, `AUTH_SECRET` and
   `NEXT_PUBLIC_ALLOW_INDEXING` in the platform's environment settings.
4. Add `humansduty.com` as a custom domain there; it will give you DNS records.
5. In hPanel → Domains → DNS records, enter those records.
6. Run `npm run db:seed` and `npm run db:import-archive` once against that
   database — from the platform's shell, or locally with `DATABASE_URL` pointed
   at it. Without them there is no admin account and no photographs.

One caveat that decides it: these platforms have **ephemeral filesystems**, so
`public/uploads` is wiped on every deploy — both the media staff upload through
the admin and the sizes `db:import-archive` generates from `content/archive/`.
Before going this route, move media to object storage — the upload pipeline is
isolated in `src/lib/media/upload.ts` for exactly this reason, and only that
file needs to change. On a VPS the disk persists, so uploads work as-is.
