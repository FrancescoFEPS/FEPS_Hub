# FEPS Master Calendar
Next.js + Clerk + Neon (Postgres), hosted on Cloudflare Workers (OpenNext adapter).

## Set up
1. Neon: create a project in an EU region (Frankfurt), copy the connection string.
2. Clerk: create an application, copy the publishable key and secret key.
3. `cp .env.example .env.local` and fill it, then `npm install` and `npm run db:push` (creates the tables).
4. Make a comms person admin: Clerk > Users > the user > Public metadata: {"role":"admin"}.

## Deploy (Cloudflare)
1. Push this folder to GitHub (FrancescoFEPS/master-calendar, private is fine).
2. Cloudflare dashboard > Workers & Pages > Create > Import a repository.
   - Build command: `npx opennextjs-cloudflare build`
   - Deploy command: `npx opennextjs-cloudflare deploy`
3. Settings > Variables and secrets: add DATABASE_URL, CLERK_SECRET_KEY, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.
   Add the same three as *Build* variables too (the build needs them).
4. Clerk dashboard: add the *.workers.dev address (or your own domain) as an allowed origin.
Test locally in the Workers runtime: `npm run preview` (uses .dev.vars).
