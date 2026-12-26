import { SignIn } from '@clerk/nextjs';

/** After signing in (or when the session only had to be renewed), go back to the page that was asked for. Only addresses of this site. */
function pathOf(url: string | string[] | undefined) {
  if (typeof url !== 'string') return undefined;
  try { const u = new URL(url, 'https://site.invalid'); const p = u.pathname + u.search; return p.startsWith('//') || p.startsWith('/sign-in') ? undefined : p; } catch { return undefined; }
}
export default async function Page({ searchParams }: { searchParams: Promise<{ redirect_url?: string | string[] }> }) {
  const back = pathOf((await searchParams).redirect_url);
  return <SignIn forceRedirectUrl={back} />;
}
