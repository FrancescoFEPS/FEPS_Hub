# FEPS Master Calendar (monorepo)

```
apps/web          Next.js app: pages and wiring only (deployed on Cloudflare Workers)
packages/core     @feps/core  pure TypeScript: config, Zod validation, approval rules. No framework, no database.
packages/db       @feps/db    Drizzle schema + repository functions (Neon Postgres)
packages/auth     @feps/auth  the only code that knows Clerk: me(), @feps-europe.eu rule, admin role
```
Rule: apps depend on packages, packages never depend on apps. A new tool (books register, API, import script) reuses
`@feps/auth` (login), `@feps/db` (add its own tables/repos) and `@feps/core` (validation) without copying code.

## Set up
1. Neon (EU region): copy the connection string. Clerk: create an app, copy both keys.
2. `cp apps/web/.env.example apps/web/.env.local`, fill it. Then `pnpm install` and `DATABASE_URL=... pnpm db:push`.
3. `pnpm dev`. Admin: Clerk > Users > user > Public metadata `{"role":"admin"}`.

## Deploy on Cloudflare (Workers Builds)
Create > Import a repository, then in the build settings:
- Root directory: `apps/web` (the repo root install runs pnpm for the whole workspace)
- Build command: `pnpm exec opennextjs-cloudflare build`
- Deploy command: `pnpm exec opennextjs-cloudflare deploy`
Add DATABASE_URL, CLERK_SECRET_KEY, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY as secrets AND as build variables.
Local Workers preview: `pnpm --filter web preview` (uses apps/web/.dev.vars).

## Database updates
`drizzle-kit push` can fail on tables that already exist ("column id is in a primary key"). For changes to an existing database, run the
SQL files in `packages/db/sql/` in the Neon SQL Editor (`0002-options.sql` adds the editable type lists, `0003-people-teams.sql` adds the teams of the people, `0004-books.sql` adds the Books register, `0005-book-history.sql` adds its history, `0006-people-portfolios.sql` adds the portfolios of the people, `0008-stats.sql` adds the Statistics tables: scan of feps-europe.eu and translations).

## Roles (Clerk > Users > Public metadata, or the Users and roles page once you are admin)
- Admin: `{"role":"admin"}` (everything)
- Editor of one module: `{"role":"editor","editorOf":["calendar"]}` or `["books"]` (or both)
- The Statistics section (scan of the website, publication and event statistics, translations) is for admins only.
- Member: nothing to set. Anyone with an @feps-europe.eu account can propose entries and books.

## PowerPoint of the statistics
The Publications and Events statistics pages have a “PowerPoint” button (built in the browser). To get the logo on the slides, put the background image at `apps/web/public/ppt-background.png` (PPT_Background_with_Logo.png, 16:9). Without it the slides are white.

## PowerPoint of the statistics
The Publications and Events statistics pages have a “PowerPoint” button (admins). The file is built in the browser (pptxgenjs). The slide background with the wave lines and the FEPS logo is `apps/web/public/ppt-background.png`: it is only used by this export (replace the file to change it).
