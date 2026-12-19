import './globals.css';
import { ClerkProvider, UserButton } from '@clerk/nextjs';
import { currentUser } from '@clerk/nextjs/server';
import { viewer } from '@feps/auth';
import { THEME_COLORS } from '@feps/core';
import { NavLinks } from '@/components/NavLinks';

export const metadata = { title: 'FEPS Hub' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  const a = await viewer();
  return (
    <ClerkProvider>
      <html lang="en">
        <head><link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet" /></head>
        <body>
          {a ? (
            <div className="shell">
              <aside className="side">
                <div className="brand"><b>FEPS</b><span>Hub</span>
                  <div className="spectrum" aria-hidden>{Object.values(THEME_COLORS).map(c => <i key={c} style={{ background: c }} />)}</div></div>
                <NavLinks can={{ calendar: a.admin || a.modules.includes('calendar'), books: a.admin || a.modules.includes('books'), admin: a.admin }} />
                <div className="who"><UserButton /><span>{a.name}</span></div>
              </aside>
              <main>{children}</main>
            </div>
          ) : <main className="solo">{u && <div style={{ position: 'fixed', top: 16, right: 16 }}><UserButton /></div>}{children}</main>}
        </body>
      </html>
    </ClerkProvider>
  );
}
