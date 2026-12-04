# Review lab (from the second account's UI/UX chat, 4 Dec 2026)

Small helpers the 6-hourly reviews used. They run the shop locally on a copy of the live branch; nothing touches ebda3.me.

- **A copy of the live branch:** `git archive origin/ccr-ca2b0d23-u6zfx5 | tar -x -C <dir>`, then link `node_modules`. Point
  the helpers at it with `UXLAB_REPO=<dir>`.
- `shop.js`: `startShop({ prepay })`, a fresh empty shop (admin password `pw-local-only`, local only).
- `lab.js`: `startAt(dataDir)`, a shop on a data folder you prepared (e.g. a copy of one with orders, printers' jobs and a
  team); `startCopy` expects a `data/seed` folder next to it (not included).
- `seed-more.js`: adds, through the shop's own API, a team of four (sherif Management, sara Finance, ahmed Operations, karim
  Catalogue: password `local-only-pass-1`, karim without one until a set-up link is made), customer accounts, approvals,
  rights requests and backups.
- `example-review.js`: the 3 Dec morning review (all Warehouse screens; a 10-line T-shirt order paid, approved and queued;
  the job card, order panel and search by code). It reads a test data folder `agents/E/data/shop` that isn't included:
  use your own, or `startShop` and build the orders as it does.
- Run Playwright one browser at a time (`flock` on a lock file) and look at every screenshot yourself.
