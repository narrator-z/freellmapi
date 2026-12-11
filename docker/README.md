# Docker Guide

Docker Compose is the recommended way to run FreeLLMAPI for personal use. The container serves the Express API and the built React dashboard from one process on port 3001, with SQLite persisted in a local bind mount.

## Quick Start

```bash
# Generate encryption key
ENCRYPTION_KEY="$(openssl rand -hex 32)"
printf "ENCRYPTION_KEY=%s\nPORT=3001\n" "$ENCRYPTION_KEY" > .env

# Create data directory
mkdir -p freellmapi-data

# Start the app
docker compose up -d
```

With this compose file the port is published only on this machine (`127.0.0.1`, the `HOST_BIND` default), so a browser on this machine creates the first dashboard account with no code. With `HOST_BIND=0.0.0.0`, plain `docker run`, or a reverse proxy in front, you need the one-time setup code from the log (`docker compose logs freellmapi`, line `First-run setup code: ...`). Enter it in the **Setup code** field that the sign-up form shows after the first try, or create the account with the `admin` config entry below. A `docker-compose.yml` from before this change does not pass `FREELLMAPI_HOST_BIND`, so it asks for the code until you update it.

Open http://localhost:3001, add provider keys on the **Keys** page, then use the generated `freellmapi-...` key with any OpenAI-compatible client.

## Example API Call

```bash
curl http://localhost:3001/v1/chat/completions \
  -H "Authorization: Bearer freellmapi-your-unified-key" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "auto",
    "messages": [{"role": "user", "content": "Say hello from FreeLLMAPI."}]
  }'
```

## Operations

```bash
# Check status
docker compose ps

# Tail logs
docker compose logs -f freellmapi

# Stop
docker compose down

# Update to latest image
docker compose pull
docker compose up -d
```

## File Structure

```
freellmapi/
├── docker-compose.yml   ← compose file (at project root)
├── .env                 ← environment config (same level as compose)
├── freellmapi-data/     ← SQLite data directory (same level)
├── docker/
│   ├── Dockerfile       ← container build file (in docker/ subdirectory)
│   └── README.md
├── server/
├── client/
└── ...
```

## Configuration

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `ENCRYPTION_KEY` | Yes | None | 64-character hex key used to encrypt provider API keys at rest. Generate it once and keep it stable. |
| `PORT` | No | `3001` | Host port exposed by Docker Compose. The container listens on port 3001. |
| `FREEAPI_DB_PATH` | No | `/app/server/data/freeapi.db` | SQLite file path. Set this when your host only persists one mounted directory. |
| `FREEAPI_DB_BACKUP_PATH` | No | None | Local encrypted backup file. Restored on startup if the DB file is missing, then refreshed while the app runs. |
| `FREEAPI_DB_BACKUP_URL` | No | None | HTTP(S) encrypted backup target. Startup uses `GET`; periodic backups use `PUT`. |
| `FREEAPI_DB_BACKUP_TOKEN` | No | None | Optional bearer token for `FREEAPI_DB_BACKUP_URL`. |
| `FREEAPI_DB_BACKUP_KEY` | No | `ENCRYPTION_KEY` | 64-character hex key for backup encryption. Use a separate stable key if possible. |
| `FREEAPI_CONFIG_PATH` | No | None | JSON config file applied idempotently after migrations on every boot. |
| `FREEAPI_CONFIG_JSON` | No | None | Inline JSON config. Takes precedence over `FREEAPI_CONFIG_PATH`. |

Data is stored in `freellmapi-data/`. Keep the same data directory and `ENCRYPTION_KEY` when upgrading, otherwise existing encrypted provider keys cannot be decrypted.

The server runs as the unprivileged `node` user (UID/GID 1000). The container
starts as root only so the entrypoint can make a best-effort ownership repair of
`/app/server/data` and the directories configured by `FREEAPI_DB_PATH` /
`FREEAPI_DB_BACKUP_PATH`. Some PaaS platforms (Railway, Render) mount persistent
storage as root-owned. The entrypoint then drops to `node` before it starts the
server. The repair cannot change ownership-pinned NFS/CIFS mounts.

If your storage is already writable by UID 1000, you can start the container
with `--user node` (or `user: node` in a Compose override). The entrypoint then
skips the repair and the container never runs as root.

The Dockerfile builds on Alpine Linux; custom `NODE_IMAGE` build arguments must
use a compatible Node Alpine image. The build uses BuildKit features
(`RUN --network=none`), so build with BuildKit enabled (the default in current
Docker and in `docker compose`).

Example `freellmapi.config.json`:

```json
{
  "admin": { "email": "ops@example.com", "password": "change-me-min-8-chars" },
  "license": "premium license key from freellmapi.co",
  "keys": [
    { "platform": "groq", "key": "gsk_...", "label": "main" }
  ],
  "customProviders": [
    {
      "baseUrl": "http://host.docker.internal:11434/v1",
      "label": "Ollama",
      "models": [
        { "model": "llama3.1:8b", "displayName": "Local Llama", "supportsTools": true }
      ]
    }
  ],
  "routing": { "strategy": "balanced" }
}
```

The optional `admin` entry creates the first dashboard account while no account
exists (ignored with a warning afterwards — a claimed install can't be taken
over by config), and `license` activates a Premium key against the license
service in the background. Both fields are optional; the file carries plaintext
secrets, so protect it like `ENCRYPTION_KEY`.

## Published Image

Images are published to GitHub Container Registry:

```bash
docker pull ghcr.io/narrator-z/freellmapi:latest
```

The Docker workflow in `.github/workflows/docker.yml` publishes images to GHCR on pushes to `main` and version tags. PRs only build (no push).
