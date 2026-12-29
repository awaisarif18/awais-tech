# Oracle deployment

Push to `master` to deploy. Pull requests into `master` run the build and smoke tests. The **Test and deploy portfolio** workflow builds for Linux ARM64, checks the homepage and project pages, and publishes a signed GitHub Release. GitHub Actions then checks that the public site serves the matching commit at `/release.txt`.

The Oracle VM checks for releases approximately every 30 seconds. It verifies the Ed25519 signature and archive SHA-256 before unpacking. The deploy user can restart or stop only the portfolio service through sudo. The web service runs as a separate unprivileged user on `127.0.0.1:3210`. Caddy fronts it on public HTTPS and redirects HTTP and `www` to `https://awaisarif.tech`.

Check the release and the services from the existing VM admin session:

```sh
curl -fsS https://awaisarif.tech/release.txt
systemctl status awais-tech.service awais-tech-deploy.timer
sudo journalctl -u awais-tech-deploy.service -u awais-tech.service -n 60
```

A release that fails its health check is replaced with the previous working release when one exists. To roll back an otherwise healthy release through CI, revert the offending commit and push the revert to `master`.

The GitHub Actions secret `PORTFOLIO_RELEASE_SIGNING_KEY` holds the private key, and `/etc/awais-tech/release-signing.pub` holds the verification key on Oracle. To rotate the signing key, pause the deployment timer, update both keys, publish a fresh commit, then resume the timer and verify the HTTPS release marker. The managed application files are under `/srv/awais-tech/`, and the image cache is under `/var/cache/awais-tech/`.

## Blog data

The blog keeps its SQLite database and uploaded images in `/var/lib/awais-tech/`, outside the release folders, so deploys never touch them. `awais-tech-blog.conf` is installed as the drop-in `/etc/systemd/system/awais-tech.service.d/blog.conf`. It creates that folder and loads `/etc/awais-tech/blog.env` (root-owned, group `awais-web`, mode 0640), which holds `BETTER_AUTH_SECRET`, `STUDIO_SETUP_TOKEN` and `INDEXNOW_KEY`. Database migrations in `drizzle/` run when the app first opens the database.

To create the first studio admin, read the token with `sudo grep STUDIO_SETUP_TOKEN /etc/awais-tech/blog.env` and open `https://awaisarif.tech/studio/setup`. The page only works while no account exists.

## Studio accounts

There's no public sign-up. Admins invite people from **Team** in the studio, which shows a one-time link (valid 7 days) to send them. The same page makes password reset links (valid 24 hours), resets 2FA, suspends accounts and shows the activity log. Every account must turn on 2FA.

If you lose access yourself (phone and backup codes gone, or password forgotten), install `awais-tech-studio-recover` to `/usr/local/sbin/` (root, mode 0755) and run it over SSH:

```bash
ssh -t oracle-devbox "sudo /usr/local/sbin/awais-tech-studio-recover --email you@example.com --reset-2fa --reset-link"
```

`--reset-2fa` turns 2FA off and signs the account out everywhere. `--reset-link` prints a password reset link that works once for an hour. Both are written to the activity log.

## Newsletter and studio email

The newsletter list lives in the site's own database. Emails go out through Resend. The signup form at the end of every post only appears once a key is set:

1. In Resend, verify the domain `awaisarif.tech` (its DNS records go in the domain registrar's DNS panel) and create an API key with **Full access** (newsletters need it to manage contacts and broadcasts).
2. Install `awais-tech-email-credentials` to `/usr/local/sbin/` (root, mode 0755), then run it and paste the key at the hidden prompt:

```bash
ssh -t oracle-devbox "sudo /usr/local/sbin/awais-tech-email-credentials"
```

It creates the "Blog subscribers" segment and the webhook in Resend if they're missing. Then it adds `RESEND_API_KEY`, `RESEND_SEGMENT_ID`, `RESEND_WEBHOOK_SECRET`, `NEWSLETTER_FROM` and `NEWSLETTER_REPLY_TO` (where replies and server alerts go, since the sending address has no inbox) to `/etc/awais-tech/blog.env`, and restarts the site. If Resend refuses anything, the file isn't touched. Studio emails come from `studio@` on the same domain unless `STUDIO_FROM` is set. Admins manage the list at `/studio/newsletter`, including CSV export.

## Blog backups

`awais-tech-backup.timer` runs `awais-tech-backup` every night at 02:30 UTC. It snapshots the database as `awais-web`, checks the snapshot's integrity, and uploads it gzipped to the `awais-tech-backups` bucket in Oracle Object Storage (Dubai). It keeps 14 daily and about 8 weekly copies, and copies new images to `media/` without ever deleting from the backup.

- Connection settings: `/etc/awais-tech/backup-target.env` (not secret).
- Keys: `/etc/awais-tech/backup.env`, root only. To replace them, run `ssh -t oracle-devbox "sudo /usr/local/sbin/awais-tech-backup-credentials"`.
- Prove a backup restores: `sudo /usr/local/sbin/awais-tech-restore-check`. It downloads the newest snapshot into a temporary folder and reports its contents.
- Run a backup now: `sudo systemctl start awais-tech-backup.service`, then `journalctl -u awais-tech-backup.service -n 20`.

### Alerts

`awais-tech-alert@.service` emails the owner when a job fails. Three jobs use it through `OnFailure=`:

- `awais-tech-backup.service`, the nightly backup.
- `awais-tech-backup-watch.timer`, daily at 12:00 UTC. It fails when the last successful backup is more than 36 hours old, which also catches a timer that stopped.
- `awais-tech-restore-check.timer`, a test restore on the 1st of each month.

Install the scripts to `/usr/local/sbin/` (root, mode 0755) and the units to `/etc/systemd/system/` (mode 0644). Run a backup once so the watch has a date to read. Send a test with `sudo systemctl start awais-tech-alert@test.service`.

## If the website stops answering

On 29 December 2026 the website hung. It had used more memory than its `MemoryHigh` of 512 MB, and above that Linux slows a process down until it stands still. systemd only restarts a process that ends, so nothing happened. Since then:

- `awais-tech.service` has no `MemoryHigh`, and `MemoryMax=1536M`. Normal use is 400 to 570 MB.
- `awais-tech-watch.timer` checks every two minutes. After three failed tries it restarts the website and sends one email. It leaves the website alone while a release is being installed, or when someone stopped it on purpose.

By hand: `sudo systemctl restart awais-tech`. What the check did: `sudo journalctl -u awais-tech-watch -n 40`.

To restore for real, stop `awais-tech.service`, put the downloaded `blog.db` in `/var/lib/awais-tech/` owned by `awais-web`, delete any `blog.db-wal` and `blog.db-shm` there, copy `media/` back with `rclone copy`, and start the service.
