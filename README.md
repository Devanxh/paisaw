# Paisaw

Split trip and household expenses with friends. It installs from the browser and works offline. What it does and why is in [docs/PRD.md](docs/PRD.md).

## Run it

1. Copy `.env.example` to `.env.local` and add the two Clerk keys.
2. `npm install`, then `npm run dev`, and open http://localhost:4360. The homepage is at `/` and the app
   itself at `/app`.

Without `DATABASE_URL`, data is kept in `.data/` on your computer. Offline mode is off in development, so
try it with `npm run build && npm start`, which needs a database.

| Command               | What it does                                        |
| --------------------- | --------------------------------------------------- |
| `npm run check`       | Types, lint, formatting, tests and a build          |
| `npm run db:generate` | Writes a migration after a change to `db/schema.ts` |
| `npm run db:migrate`  | Brings the database in `DATABASE_URL` up to date    |

## Put it online

1. **Neon:** create a project in **Singapore** (the region can't be changed later) and copy the pooled
   connection string.
2. **Clerk:** create an application with Google as the only login.
3. **Vercel:** import the repo and add the values from `.env.example`. `vercel.json` sets the region and
   updates the database on each deploy.

Clerk's production mode needs a domain you own. Preview deployments use the same database as the live app
unless you give them another `DATABASE_URL`.

## Where things are

| Folder         | What is in it                                                            |
| -------------- | ------------------------------------------------------------------------ |
| `lib/`         | Money, splits, balances, and `apply.ts`: the rules for every change      |
| `client/`      | This device's copy of the data, the queue of unsent changes, and syncing |
| `server/`      | Applies changes to the database with the same rules as the browser       |
| `components/`  | Screens and forms. The homepage is in `landing/`                         |
| `public/sw.js` | Keeps the app's files for offline use                                    |

## Made with

- [React Bits](https://reactbits.dev) for some of the moving parts, copied into `components/bits/` with its
  [licence](components/bits/LICENSE.md) (MIT + Commons Clause)
- [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0) to read bills on the device. A script
  copies it to `public/ocr/` before each run and build
- [Currency-api](https://github.com/fawazahmed0/exchange-api) for the day's exchange rates
- Bricolage Grotesque and DM Sans (SIL Open Font License)
