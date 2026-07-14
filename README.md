# Zekri Dental Clinic — Patient Follow-up Tracker

A small internal tool for logging patient complaints and appointment requests,
so reception and the community manager can hand them off to each doctor's
assistant for follow-up calls.

## What's in this folder

```
zekri-clinic-app/
├── server.js         → the backend (Node.js + Express)
├── package.json       → lists the one dependency (Express)
├── data.json           → created automatically on first run — this is your database
└── public/
    ├── index.html      → page shell
    ├── style.css        → all styling
    └── app.js            → all app logic (login, dashboards, permissions)
```

All patient data lives in `data.json` on the server. There's no external
database to set up.

## Running it locally (to try it out first)

You need [Node.js](https://nodejs.org) version 18 or newer installed.

```bash
cd zekri-clinic-app
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

Default access codes (change these immediately from the Community Manager
dashboard → "Staff & access" tab):
- Community Manager: `1234`
- Reception: `2024`

## Hosting it for real — three easy options

### Option A: Render.com (easiest, free tier available)
1. Push this folder to a GitHub repository.
2. Go to [render.com](https://render.com) → New → Web Service → connect your repo.
3. Settings: Build command `npm install`, Start command `npm start`.
4. Deploy. Render gives you a public URL like `https://zekri-clinic.onrender.com`.
5. **Important:** Render's free tier has an ephemeral filesystem — `data.json`
   can be wiped on redeploys/restarts. For a clinic actually relying on this
   data, use Render's "Persistent Disk" add-on (a few dollars a month) and
   mount it at `/opt/render/project/src`, or upgrade to Option C below.

### Option B: Railway.app (easiest with persistent storage)
1. Push this folder to GitHub.
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub repo.
3. Add a **Volume** in Railway's dashboard and mount it to `/app` (or wherever
   your repo lives) so `data.json` survives restarts.
4. Railway auto-detects Node and runs `npm start`. You'll get a public URL.

### Option C: Your own VPS (e.g. DigitalOcean, Hetzner, OVH) — most control
1. Get a small VPS (the cheapest tier, ~$4-6/month, is plenty for this).
2. SSH in, install Node.js 18+ (`curl -fsSL https://deb.nodesource.com/setup_18.x | sudo bash -` then `sudo apt install nodejs`).
3. Upload this folder (e.g. `scp -r zekri-clinic-app you@your-server:/home/you/`).
4. Install [PM2](https://pm2.keymetrics.io) to keep the app running:
   ```bash
   cd zekri-clinic-app
   npm install
   sudo npm install -g pm2
   pm2 start server.js --name zekri-clinic
   pm2 save
   pm2 startup   # follow the printed instructions so it restarts on reboot
   ```
5. Put Nginx in front of it as a reverse proxy so you can use a normal domain
   and free HTTPS via [Certbot](https://certbot.eff.org/):
   ```nginx
   server {
       listen 80;
       server_name tracker.yourclinic.com;
       location / {
           proxy_pass http://localhost:3000;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
       }
   }
   ```
   Then: `sudo certbot --nginx -d tracker.yourclinic.com`

Any of these three will work well for a small clinic team. Railway or a VPS
are the safer picks if you want to be sure your data.json never gets wiped.

## Backing up your data

`data.json` is your entire database — patients, doctors, assistants, and
access codes. Back it up periodically:
```bash
cp data.json data-backup-$(date +%F).json
```
On a VPS you can automate this with a daily cron job.

## Security notes (please read)

- This app uses simple PIN-style access codes, not encrypted passwords or
  individual logins with email verification. That's a reasonable tradeoff
  for a small internal tool used by a handful of trusted staff, but:
  - Anyone with the reception or admin code has that role's full access.
  - Always serve this over **HTTPS** in production (Option A/B give you this
    automatically; on your own VPS, use Certbot as shown above) — otherwise
    access codes and patient phone numbers travel in plain text.
  - Don't expose this on the open internet without HTTPS, and consider
    restricting access further (e.g. a VPN, or IP allow-listing) since it
    holds patient contact information.
- If the clinic grows or this becomes a permanent system, it would be worth
  upgrading to per-person accounts with real passwords and an audit log —
  happy to help with that evolution when you're ready.

## Customizing

- Status options, colors, and labels: edit the `STATUSES` array near the top
  of `public/app.js`.
- Clinic name / branding: edit `public/index.html` and the `<title>` /
  `.brand` text in `public/app.js`.
- Colors: edit the `:root` CSS variables at the top of `public/style.css`.
