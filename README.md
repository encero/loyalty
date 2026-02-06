# Loyalty Cards

A PWA for storing and managing loyalty card barcodes. Built with React, Convex, and a retro terminal aesthetic.

## Prerequisites

- [Node.js](https://nodejs.org/) (v22+)
- [pnpm](https://pnpm.io/)
- A [Convex](https://convex.dev/) account

## Setup

```bash
pnpm install
```

Copy the example env file and fill in your Convex deployment URL:

```bash
cp .env.local.example .env.local
```

Start the Convex dev server and the frontend together:

```bash
npx convex dev & pnpm dev
```

The app will be available at `http://localhost:3000`.

## Deployment

The app deploys to [Cloudflare Workers](https://workers.cloudflare.com/) via GitHub Actions on every push to `main`.

### First-time setup

1. Create a [Cloudflare API token](https://dash.cloudflare.com/profile/api-tokens) using the **"Edit Cloudflare Workers"** template.

2. In your GitHub repo, go to **Settings > Secrets and variables > Actions** and add:

   | Secret                 | Value                              |
   | ---------------------- | ---------------------------------- |
   | `CLOUDFLARE_API_TOKEN` | Your Cloudflare API token          |
   | `VITE_CONVEX_URL`      | Your Convex deployment URL         |

3. Deploy Convex backend functions to production:

   ```bash
   npx convex deploy
   ```

4. Push to `main` — GitHub Actions will build and deploy the frontend automatically.

### Manual deploy

```bash
VITE_CONVEX_URL=https://your-deployment.convex.cloud pnpm build
npx wrangler deploy
```
